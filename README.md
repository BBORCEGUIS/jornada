# Jornada · Turnos rotativos

Para publicar en GitHub Pages, copia index.html, styles.css, calculo.js y app.js juntos en la carpeta publicada. No hace falta compilar. La importación y exportación requieren conexión para cargar SheetJS desde su CDN.

Pulsa **Ver ejemplo** para probar una semana ficticia. Sus cambios son temporales. Para usar datos reales, carga un .xlsx con una columna NOMBRE y siete pares de entrada y salida de lunes a domingo. Elige tu nombre e ingresa las tarifas. Puedes usar coma o punto y hasta dos decimales. Si falta una tarifa necesaria se muestra un guion. Escribe 0 si corresponde un pago de cero.

El navegador guarda localmente la selección y las preferencias por persona, no el archivo. Al cambiar de semana vuelve a cargar el horario. En equipos compartidos borra los datos al terminar. No publiques archivos de personal.

## Cálculo

Cada turno se asigna al día de entrada. Una salida anterior indica el día siguiente. Una marca vacía o en cero (incluida medianoche exacta) invalida el par. Otras sedes y días libres suman cero. Se admite un turno por día. Las marcas se redondean al minuto más cercano.

En **Mi jornada** ajusta las horas ordinarias, la comida y su umbral. El descanso se aplica solo si la duración supera el umbral. Como el archivo no indica la pausa, se estima a las cuatro horas desde la entrada. Puedes modificar ese valor. Si no cabe antes del límite ordinario o de la salida se adelanta hasta que quepa.

Cada minuto trabajado se clasifica según el tiempo acumulado desde la entrada y la hora del reloj. La noche incluye las 19:00 y termina justo a las 06:00. El recargo opcional se aplica solo a minutos nocturnos ordinarios. El pago adicional excluye el sueldo base. Se redondea cada concepto diario al centavo y se suman los importes de la semana.

## Ejemplos

Con 8 horas ordinarias, comida de 30 minutos si se superan 8 horas, extra diurna a $1,80/h, extra nocturna a $2,20/h y sin recargo ordinario

- **13:00–22:00**. Pausa de 17:00 a 17:30. Hasta las 19:00 se trabajan 5 h 30 min. De 19:00 a 21:30 se completan las 8 horas. De 21:30 a 22:00 se paga media hora extra nocturna por $1,10.
- **07:30–21:00**. Pausa de 11:30 a 12:00. A las 16:00 se completan las 8 horas. Hasta las 19:00 se pagan 3 horas extra diurnas por $5,40. De 19:00 a 21:00 se pagan 2 horas extra nocturnas por $4,40. Total de $9,80.
