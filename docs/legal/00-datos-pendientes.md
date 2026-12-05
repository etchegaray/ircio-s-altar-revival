# Borradores legales: datos pendientes

Son borradores sin revisar por un profesional. No publicar ni emitir certificados hasta completar los huecos `[ENTRE CORCHETES]` y validarlos con un asesor.

## Documentos
- `01-aviso-legal.md`
- `02-privacidad.md`
- `03-cookies.md`
- `04-condiciones-compra-y-donativos.md`
- `certificado-donacion.html` (con datos ficticios y marca de muestra; sustituirlos y quitar la marca cuando estén los reales)

## Datos que hay que completar
- [ ] Nombre legal del titular, NIF/CIF, domicilio, teléfono y correo de contacto
- [ ] Inscripción registral (registro y número)
- [ ] Nombre y cargo de quien firma los certificados
- [ ] Gastos, zonas y plazos de envío; quién paga la devolución
- [ ] Plazos de conservación de datos
- [ ] Proveedor del hosting (razón social)

## Comprobar antes de prometer desgravación
- [ ] El titular es una entidad beneficiaria del mecenazgo según la Ley 49/2002 (art. 16 o disposiciones adicionales). Un particular o una asociación sin declaración de utilidad pública no puede dar derecho a deducción.
- [ ] Quién presentará el modelo 182 a Hacienda (cada enero, con los donativos del año anterior).

## Cambios necesarios en la web (no hechos)
- [x] Opción de certificado (NIF y domicilio): base de datos y funciones desplegadas; la web, con la próxima publicación.
- [ ] Publicar las páginas legales y enlazarlas en el pie.
- [ ] Casilla de aceptación de la privacidad en donativos, compra e inscripciones.
- [ ] Alojar las tipografías en la propia web (ahora se cargan desde Google Fonts).

## Stripe (pendiente de datos)

Las claves no van en el repositorio: se guardan en Supabase (Edge Functions > Secrets).

- [ ] Completar en Stripe los datos del titular y la cuenta bancaria, y activar la cuenta
- [ ] Activar Bizum en los métodos de pago
- [ ] Cambiar `STRIPE_SECRET_KEY` por la clave real
- [ ] Crear el webhook en modo real hacia la función `stripe-webhook`, con los eventos `checkout.session.completed` y `checkout.session.async_payment_succeeded`
- [ ] Cambiar `STRIPE_WEBHOOK_SECRET` por el secreto de ese webhook
- [ ] Hacer un pago real pequeño y comprobar registro y correos
