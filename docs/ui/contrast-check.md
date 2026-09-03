# Verificación de contraste de tokens

Fecha: 2026-09-03. Cálculo sRGB de luminancia relativa y ratio (Lclaro + 0.05)/(Loscuro + 0.05), sin transparencia. Umbral interno 4.5:1 para texto y 3:1 para borde funcional. No sustituye auditoría de la UI implementada.

| Frente | Fondo | Ratio | Resultado |
|---|---|---:|---|
| surface | primary | 11.21:1 | Cumple umbral |
| surface | primary-hover | 13.92:1 | Cumple umbral |
| muted | canvas | 5.27:1 | Cumple umbral |
| body | canvas | 5.99:1 | Cumple umbral |
| secondary-text | surface | 5.49:1 | Cumple umbral |
| primary | primary-soft | 9.67:1 | Cumple umbral |
| ink | gold | 13.24:1 | Cumple umbral |
| surface | red | 6.63:1 | Cumple umbral |
| danger | red-soft | 6.65:1 | Cumple umbral |
| success | success-soft | 6.37:1 | Cumple umbral |
| warning | gold-soft | 6.43:1 | Cumple umbral |
| charcoal | silver | 14.58:1 | Cumple umbral |
| surface | navy | 16.34:1 | Cumple umbral |
| control-border | surface | 4.61:1 | Cumple umbral |

No usar blanco sobre dorado ni tints claros. Verificar por separado estados deshabilitados, transparencias, focos y cualquier combinación nueva al implementar.
