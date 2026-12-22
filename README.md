# Agenda de talleres

Muestra independiente de **Bootstrap 5** y TypeScript: una agenda ficticia para elegir día, filtrar talleres y gestionar el aforo de cada sesión. La cuadrícula se adapta al ancho. La ficha usa Offcanvas con una barra de acciones fija; «Mis reservas» reúne las sesiones reservadas, aunque no estén en el día seleccionado. El comprobante incluye los datos de la sesión, un código que puedes copiar y una descarga de texto. La reserva requiere un nombre ficticio y entrega un código de cancelación. Solo se guarda en el navegador el nombre y la huella del código. El código protege el flujo de la interfaz, no es una autorización de servidor. Las plazas de ejemplo no se pueden liberar. Los contadores sin comprobante de la primera versión no se convierten en reservas. Las plazas y «Mis reservas» se actualizan automáticamente entre pestañas del mismo origen; si los datos guardados no se pueden leer, se bloquean los cambios sin sobrescribirlos. No hay inscripciones reales ni servidor de datos.

```bash
npm ci
npm test
npm run build
npx serve dist
```

El directorio `dist/` incluye los archivos estáticos y Bootstrap; puede alojarse en un subdirectorio. La lógica de aforo y filtrado está en `src/schedule.ts`, el comprobante en `src/receipt.ts` y la interfaz en `src/app.ts`. Abre la demo por HTTPS o localhost para generar códigos y usar el portapapeles.
