# Frontend uniTask

Angular 22 standalone + Tailwind 4. Node 24.15+ y npm 11. Ver README raíz para MySQL Docker y backend.

```sh
npm ci
npm start
```

Abre http://localhost:5174. `/api/**` se envía al backend en 127.0.0.1:3333 mediante `proxy.conf.json`; sin backend solo carga la pantalla, no se simula autenticación.

`npm run build`: producción. `npm test -- --watch=false`: pruebas del shell.

`core`: HTTP/sesión/guardas. `shared`: shell. `features`: auth, home, users y profile. I2/I3 agregan sus funcionalidades respetando docs/ui, sin duplicar cliente HTTP ni navegación global.
