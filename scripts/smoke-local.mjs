// Prueba contra el entorno Docker de desarrollo. Crea una cuenta QA y la desactiva.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const source = readFileSync(new URL('../apps/backend/.env', import.meta.url), 'utf8')
const env = Object.fromEntries(source.split(/\r?\n/).filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]))
assert.equal(env.NODE_ENV, 'development', 'Esta prueba solo se permite en desarrollo')
const origin = 'http://localhost:5174'
class Client {
  cookies = new Map()
  async request(method, path, body, csrf = true) {
    if(method !== 'GET' && csrf) await this.request('GET', '/api/v1/auth/csrf')
    const headers = { 'Content-Type':'application/json', Origin:origin, Cookie:[...this.cookies].map(([k,v])=>`${k}=${v}`).join('; ') }
    if(csrf && this.cookies.has('XSRF-TOKEN')) headers['X-XSRF-TOKEN'] = decodeURIComponent(this.cookies.get('XSRF-TOKEN'))
    const r = await fetch(origin+path, { method, headers, ...(body?{body:JSON.stringify(body)}:{}) })
    for(const cookie of r.headers.getSetCookie()) { const pair=cookie.split(';')[0];this.cookies.set(pair.slice(0,pair.indexOf('=')), pair.slice(pair.indexOf('=')+1)) }
    const text=await r.text(); let json; try{json=JSON.parse(text)}catch{json={text}}
    return {status:r.status,body:json,headers:r.headers}
  }
}
let checks=0
function status(r,expected,label){assert.equal(r.status,expected,`${label}: ${JSON.stringify(r.body)}`);checks++;console.log(`PASS ${label} (${expected})`);return r.body}
const admin = new Client(), guest = new Client(), dev = new Client(), oldSession = new Client()
status(await guest.request('GET','/api/health'),200,'Angular proxy → Adonis → MySQL')
status(await guest.request('GET','/api/v1/auth/me'),401,'Ruta privada rechaza anónimo')
status(await guest.request('POST','/api/v1/auth/login',{email:'gener@unitask.local',password:'invalid'},false),403,'CSRF requerido')
status(await guest.request('POST','/api/v1/auth/login',{email:'gener@unitask.local',password:'invalid'}),401,'Contraseña incorrecta')
status(await admin.request('POST','/api/v1/auth/login',{email:'gener@unitask.local',password:env.DEMO_PASSWORD}),200,'Login administrador')
const roles=status(await admin.request('GET','/api/v1/roles'),200,'Roles persistidos').data
const roleId=roles.find(r=>r.slug==='developer').id
const email=`qa.${Date.now()}@unitask.test`,password=randomBytes(18).toString('base64url')
let user
try {
  status(await admin.request('POST','/api/v1/users',{fullName:'X',email:'invalid',password:'short',roleId}),422,'Validación VineJS')
  user=status(await admin.request('POST','/api/v1/users',{fullName:'Prueba QA local',email,password,roleId}),201,'Crear usuario').data
  assert.equal(user.password,undefined);assert.equal(user.authVersion,undefined)
  status(await admin.request('POST','/api/v1/users',{fullName:'Prueba QA local',email,password,roleId}),409,'Correo duplicado')
  status(await admin.request('GET',`/api/v1/users/${user.id}`),200,'Consultar usuario')
  status(await admin.request('GET','/api/v1/users?search='+encodeURIComponent(email)),200,'Buscar usuarios')
  status(await dev.request('POST','/api/v1/auth/login',{email,password}),200,'Login Developer')
  oldSession.cookies=new Map(dev.cookies)
  status(await dev.request('GET','/api/v1/users'),403,'Developer no administra usuarios')
  status(await dev.request('PUT','/api/v1/profile',{fullName:'Prueba QA editada'}),200,'Editar perfil propio')
  status(await dev.request('POST','/api/v1/auth/change-password',{currentPassword:'incorrecta',password}),401,'Cambio exige contraseña actual')
  const nextPassword=randomBytes(18).toString('base64url')
  status(await dev.request('POST','/api/v1/auth/change-password',{currentPassword:password,password:nextPassword}),200,'Cambiar contraseña')
  status(await oldSession.request('GET','/api/v1/auth/me'),401,'Revocación de sesión anterior')
  status(await dev.request('POST','/api/v1/auth/login',{email,password:nextPassword}),200,'Login con nueva contraseña')
  const known=status(await guest.request('POST','/api/v1/auth/forgot-password',{email}),200,'Solicitar recuperación SMTP')
  const unknown=status(await guest.request('POST','/api/v1/auth/forgot-password',{email:'no-existe@unitask.test'}),200,'Recuperación sin enumerar cuentas')
  assert.deepEqual(known,unknown)
  const inbox=await (await fetch('http://localhost:8025/api/v1/messages')).json()
  const mail=inbox.messages.find(m=>m.To.some(to=>to.Address===email))
  assert.ok(mail,'Correo debe llegar al buzón Mailpit')
  const detail=await (await fetch('http://localhost:8025/api/v1/message/'+mail.ID)).json()
  const token=detail.Text.match(/token=([a-f0-9]{64})/)?.[1]
  assert.ok(token,'Correo contiene enlace de recuperación')
  const resetPassword=randomBytes(18).toString('base64url')
  status(await guest.request('POST','/api/v1/auth/reset-password',{token,password:resetPassword}),200,'Restablecer contraseña por correo')
  status(await guest.request('POST','/api/v1/auth/reset-password',{token,password:resetPassword}),400,'Token de un solo uso')
  status(await dev.request('GET','/api/v1/auth/me'),401,'Reset revoca sesiones')
  status(await dev.request('POST','/api/v1/auth/login',{email,password:resetPassword}),200,'Acceso tras recuperación')
  status(await admin.request('PUT',`/api/v1/users/${user.id}`,{fullName:'Prueba QA completada',email,roleId,active:true}),200,'Actualizar usuario')
  status(await admin.request('DELETE',`/api/v1/users/${user.id}`),204,'Baja lógica')
  status(await dev.request('GET','/api/v1/auth/me'),401,'Baja revoca sesión')
  status(await dev.request('POST','/api/v1/auth/login',{email,password:resetPassword}),401,'Cuenta inactiva no ingresa')
  status(await admin.request('DELETE','/api/v1/users/1'),409,'No desactivar cuenta propia')
  status(await admin.request('POST','/api/v1/auth/logout'),200,'Logout')
  status(await admin.request('GET','/api/v1/auth/me'),401,'Logout elimina acceso')
  console.log(`${checks} verificaciones HTTP aprobadas. Cuenta QA conservada inactiva para trazabilidad.`)
} finally {
  if(user){await admin.request('POST','/api/v1/auth/login',{email:'gener@unitask.local',password:env.DEMO_PASSWORD});await admin.request('DELETE',`/api/v1/users/${user.id}`);await admin.request('POST','/api/v1/auth/logout')}
}
