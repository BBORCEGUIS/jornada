# Jornada

Abre index.html con conexión a internet para cargar SheetJS 0.20.3. Pulsa **Ver ejemplo** para explorar una semana ficticia. Los cambios en el ejemplo son temporales.

## Publicar en GitHub Pages

1. En tu cuenta de GitHub crea un repositorio público llamado `jornada`. Puedes inicializarlo con un README para crear la rama principal.
2. Descomprime el ZIP. En **Add file → Upload files**, sube index.html, styles.css y app.js directamente a la raíz del repositorio. Confirma con **Commit changes**. Este README es opcional. No subas horarios, exportaciones ni configuraciones.
3. En **Settings → Pages → Build and deployment**, selecciona **Deploy from a branch**, la rama principal y **/(root)**. Pulsa **Save**.
4. Cuando termine el despliegue, abre **Visit site** desde Pages. El enlace tendrá la forma `https://usuario.github.io/jornada/`.

[Guía oficial de publicación](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Cálculo semanal

- Importa un .xlsx con la columna NOMBRE y siete pares de entrada y salida. Se usa la primera hoja compatible. Se reconocen días en español, con o sin tildes y números. Si solo hay fechas, se supone orden de lunes a domingo después de NOMBRE. Se admite un turno por día. Las fórmulas necesitan resultados guardados en el archivo.
- Selecciona tu registro. Si hay nombres y cargos repetidos, verifica el orden de las filas. En Configuración elige solo horas, sueldo mensual dividido entre las horas del divisor, o tarifa directa. Introduce tus importes y revisa los porcentajes. Las tarifas empiezan en cero.
- Las horas se redondean al minuto. La pausa se resta al final del turno cuando supera el umbral. Los turnos que cruzan medianoche se asignan al día de entrada. Las marcas de otra sede no suman horas. Revisa los turnos incompletos o con horas idénticas.
- Cada minuto se paga una vez a la tarifa base, más el recargo que corresponda. Las extras especiales incluyen nocturnas, descansos trabajados y festivos seleccionados. No acumulan otro recargo. La suma semanal usa importes diarios redondeados. Es una estimación según tus parámetros.
- El Excel de salida contiene únicamente la persona seleccionada. Incluye duraciones numéricas y separa extras diurnas y especiales.

## Privacidad

El horario se procesa en memoria. El sitio solicita los archivos estáticos y la biblioteca de SheetJS por internet. La aplicación no transmite el Excel, los nombres ni los importes. El navegador guarda identificadores de los registros seleccionados (nombre, cargo y orden), preferencias y tarifas en localStorage sin cifrar. Otros sitios bajo el mismo origen de GitHub Pages pueden acceder a ese almacenamiento. Usa solo código de confianza bajo ese origen.

En equipos compartidos usa **Borrar datos locales y cerrar horario** al finalizar. Los archivos descargados y el portapapeles se gestionan por separado. El JSON incluye las tarifas y excluye los festivos temporales.
