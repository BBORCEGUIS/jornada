# Jornada · Mis horas extra

1. Sube tu horario semanal en Excel (.xlsx).
2. Elige tu nombre.
3. Escribe cuánto te pagan por una hora extra. El total se actualiza al instante. Puedes dejar la tarifa vacía para ver solo las horas.

En **Mi jornada** puedes cambiar las horas de trabajo y los minutos de comida. Con 8 horas de trabajo y 30 minutos de comida, si entras a las 08:00, las horas extra empiezan a las 16:30. Si sales a las 17:00, sumas 30 minutos extra. La regla es igual todos los días.

Se suman los minutos que superan la jornada de cada día. Los días cortos no restan horas extra. Cada turno pertenece al día de entrada, incluso si termina al día siguiente. El importe se redondea una vez al final de la semana. Solo incluye las horas extra a la tarifa indicada.

La primera hoja compatible debe tener NOMBRE y siete pares de entrada y salida de lunes a domingo. Se admite un turno por día. Los días libres, otras sedes y registros incompletos suman cero.

El Excel se procesa en el navegador. La aplicación usa SheetJS desde un CDN y guarda localmente la selección, la tarifa y los ajustes. En equipos compartidos borra los datos al terminar. No subas horarios ni exportaciones a GitHub.
