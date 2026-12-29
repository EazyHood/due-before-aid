# Due Before Aid en español

Descomprime el kit, abre `index.html` y pulsa **ES**. En el repositorio, la página está en `docs/index.html`. El selector de idioma traduce los controles y ejemplos. Los nombres que escribas en tu plan se conservan. También puedes usar la [versión en línea](https://eazyhood.github.io/due-before-aid/?lang=es).

## Antes de ver la solución

Prueba la [actividad de tres preguntas](https://eazyhood.github.io/due-before-aid/workshop.html?lang=es) o abre `workshop.html` en el kit y pulsa **Español**. Para trabajar en grupo puedes imprimir la hoja en blanco antes de elegir las respuestas. Al pulsar **Comprobar respuestas** verás la explicación de cada paso. El ejercicio usa solo el caso ficticio.

## ¿En qué momento faltan los 300 dólares?

Antes de abrir la propuesta, intenta localizar la primera fecha en que el saldo cae por debajo de la reserva. En el ejercicio **Semana de mudanza** la reserva es cero.

1. Al estudiante le quedan 980 USD al mudarse. El depósito de 300 del 28 de agosto le deja 680.
2. Cambia la llegada del reembolso de 1.400 al **31 de agosto**. El alquiler del día siguiente queda cubierto. Prueba el **1 de septiembre**. Faltan 220 porque primero se descuentan los pagos del día.
3. Lleva la fecha al **8 de septiembre**. Los libros cuestan 80 el día 3. En el peor momento faltan 300. Después del reembolso y de pagar 140 de mercado, quedan 960.
4. Abre **Ver una opción de pago**. Imagina que se pueden solicitar diez días extra y que hacen falta al menos 450 el día del vencimiento. Si lo aceptan sin recargo, pagar 600 el día 1 deja 80 para libros. Los otros 300 se pagarían el día 9.
5. Pulsa **Probar contraoferta**. Si solo se aplazan 299,99, el 3 de septiembre falta un centavo. Prueba ahora adelantar un día el segundo pago de 300. El día 8 se cobra antes de que entre el dinero. Restablece todo para volver a la propuesta.
6. Compara los dos calendarios y abre **Preparar solicitud**. Revisa el borrador. Puedes editarlo y descargarlo. La aplicación no lo envía por ti. Si el vencimiento es hoy o ya pasó, el texto pregunta por las opciones disponibles y omite la propuesta de fechas.

**Para explicar el cálculo.** Al mover una parte del alquiler del día 1 al 9, esa cantidad queda disponible del 1 al 8, ambos incluidos. El día 9 se usa y se vuelve al mismo saldo del calendario original. El algoritmo busca uno o dos pagos que cubran todos los días en rojo. Entre opciones válidas prefiere menos solicitudes, menor importe aplazado y luego menos dinero retenido durante menos tiempo. Por último vuelve a calcular la cuenta día por día. La [demostración en inglés](method.md) explica por qué basta con probar esos intervalos.

## ¿Y si hay que pagar para dividir la cuenta?

Elige **Comparar cuotas** en *Semana de mudanza*. Tres cuotas de 580, 160 y 160 USD sustituyen el alquiler de 900. El caso ficticio cobra otros 25 USD el 1 de septiembre. El saldo al final del ejercicio es positivo y aun así faltan 5 USD para los libros.

1. Abre **¿De dónde sale el faltante?**. El día 3 empieza con 75 y los libros cuestan 80. El reembolso llega después.
2. Prueba el cargo de 20. Ese es el máximo para el día 1. Con 20,01 falta un centavo. El cargo de 20 deja 940 al final.
3. Recupera las condiciones anteriores. Prueba el 9 de septiembre sin cambiar los 25. Quedan 935 y los pagos están cubiertos. Si el cobro se mueve solo al día 8, se descuenta antes de recibir el reembolso.
4. Abre **Ver la consulta para quien cobra**. La impresión desde **esa ventana** incluye el importe y la fecha originales, las nuevas cuotas y el cargo. Revisa también el encabezado y el pie de página que añada el navegador. Si cierras la ventana, imprimir desde el planificador vuelve a mostrar el plan privado. La página no envía mensajes.

Si marcas una reserva de 10 USD y bajas el cargo a 15, el peor saldo sigue en 5 USD. Los pagos se cubren. Faltan 5 para conservar la reserva. Con un cargo de 25, el peor saldo es −5. Harían falta 5 para los pagos y 10 para la reserva.

Puedes probar un pago de al menos dos unidades mínimas, incluso si es fijo. Reparte exactamente el pago en dos a seis cuotas positivas, por orden de fecha, y separa el cargo único. Si no hay cargo, escribe 0. Usa una sola moneda y las primeras 366 fechas a partir del inicio. Incluye los demás compromisos hasta el último cobro. La comparación usa el reembolso más tardío con independencia del selector. El cálculo de cuotas es independiente de la búsqueda gratuita de aplazamientos. Confirma los cambios y todos los cargos por escrito antes de modificar el calendario real. Intereses, sanciones, cambios de matrícula y cobros múltiples requieren verificar las condiciones aparte.

Cada pago conserva su borrador al cerrar el comparador. Puedes deshacer el último cambio rápido de cada pago hasta que edites ese borrador. Se descarta al cambiar los datos del plan, abrir otro plan, deshacer una edición del plan o recargar. **Vaciar** limpia el borrador seleccionado. Para guardar tu consulta aparte, revisa lo que vas a imprimir.

## ¿Pagarías 25 dólares por tener dos días más?

Supón que rechazan el aplazamiento sin cargo. Compara las tres cuotas con pagar los 900 USD de una sola vez el 1 de septiembre. Si en cambio aceptan por escrito 600 ese día y 300 el 9 de septiembre sin cargo, bastan 440 USD disponibles el 8 de septiembre. Así los 680 que quedan tras el depósito cubren 600 de alquiler y 80 de libros, y los 440 cubren el resto del alquiler y el mercado.

En el [ejemplo con cuotas](https://eazyhood.github.io/due-before-aid/?lang=es&exercise=offer), deja el cargo de 25 USD el 1 de septiembre. Usa los cuatro pagos originales y reserva cero. Abre **¿Y si cambia el reembolso?**. Las dos franjas usan las mismas fechas. La parte lisa muestra cuándo alcanza el dinero y las rayas marcan un faltante. La línea negra señala la fecha que pruebas.

- Pulsa **Original** en la prueba. Si recibes 440 USD el 31 de agosto, el alquiler completo y los demás pagos quedan cubiertos. Terminas justo en cero. Con las cuotas te faltan 25 el 22 de septiembre.
- Pulsa **Cuotas**. Con 465 USD el 2 de septiembre se cubre todo en cuotas. Con el calendario original ya te faltaban 220 para el alquiler el día 1. En la prueba escribe **464,99**. Con las cuotas faltará un centavo al final.
- Avanza al **3 de septiembre** y escribe **1400**. Las cuotas dejan 75 para libros de 80. El problema ahora es cuándo puedes usar el dinero.

Abre **Comparar saldos mínimos** dentro de la prueba. Con 465 USD el 2 de septiembre, el saldo final con cuotas es cero. **Mínimos con cuotas** encima de la prueba mantiene el supuesto inicial de 1400 el 8 de septiembre y el saldo final de 935. Cada tabla indica el monto y la fecha que usa. Las flechas junto al selector avanzan o retroceden un día.

La prueba solo cambia las dos franjas, su explicación y su propia tabla. Usa **Original** y **Cuotas** para repetir los dos casos. Pulsa **Restablecer la prueba** para volver al reembolso del plan. Se conservan los borradores de cada pago mientras trabajas en ese plan. La prueba no aparece en el JSON, en el CSV ni en la hoja para quien cobra. Si defines el reembolso en cero en el plan principal, la prueba no aparece.

## Para usarlo con tus propios datos

Deshacer puede recuperar el plan anterior aunque abras un ejemplo. En un equipo compartido, guarda lo que necesites y recarga antes de ceder el equipo. Las contraofertas se conservan por propuesta al alternar idiomas o cerrar la ventana de diálogo. Se borran al editar o sustituir el plan, deshacer un cambio del plan o recargar la página.

- Guarda primero una copia si quieres conservar el plan abierto. En **Nuevo plan**, elige una sola moneda y una fecha inicial. Escribe el dinero que ya puedes usar y la reserva que te propones mantener intacta.
- Añade cada ingreso en la fecha en que puedes gastarlo. Para un reembolso incierto, introduce la cantidad realmente disponible y las fechas más temprana y más tardía. Para probar qué pasaría si no llega, deja desmarcada **Espero un reembolso de ayuda** al crear el plan. Si ya lo añadiste, abre **Reembolso de ayuda**, pulsa **Eliminar** y, al terminar la comparación, usa **Deshacer**. Evita contar dos veces un ingreso incluido en el saldo inicial.
- Introduce los pagos completos con sus fechas originales. Para un pago fijo deja desmarcada **Puedo preguntar si aceptan un aplazamiento**. Si quieres probar otra fecha, marca la casilla, escribe de 1 a 60 días adicionales y especifica la parte mínima que se pagaría al vencer.
- Se aceptan 32 movimientos y un reembolso en 366 días calendario. Un pago puede aplazarse hasta 60 días en la simulación. En COP, CLP y JPY se trabaja con unidades enteras. Para las demás monedas usa hasta dos decimales. No escribas separadores de miles. No se hace cambio de divisas.
- Confirma con la institución qué importe se desembolsa, a quién, en qué cuenta y en qué fecha. Comprueba días hábiles, restricciones, demoras, recargos y autorizaciones por escrito. Mantén las obligaciones iniciales hasta confirmar las nuevas condiciones. Esta herramienta educativa no realiza pagos ni determina si tienes derecho a una ayuda.

**Prueba en pesos colombianos.** Inicia el 20 de enero de 2027 con 750000 y reserva de 50000. Introduce 420000 disponibles entre el 21 y el 28 de enero. El día 23 vence un pago de 875000, con hasta diez días extra y mínimo de 500000. En el escenario tardío quedarían 700000 el día 23 y 175000 el 29, si lo aceptan. Aplazar solo 174999 deja un peso por debajo de la reserva.

## Tres ejercicios para un taller

| Caso en Ejemplos | Pregunta | Comprobación |
|---|---|---|
| Dos vencimientos | ¿Basta con un sí? | Hay que aplazar 240 de cada cuenta. Si solo una acepta, aún faltan 240. Si las dos rechazan, faltan 480. |
| El dinero no alcanza | ¿Se arregla dando más plazo? | Faltan al menos 190 al cierre, incluso con los plazos permitidos. |
| Llegan el mismo día | ¿Se puede cerrar en positivo y no alcanzar por la mañana? | Faltan 50 antes del abono aunque al final quedan 980. |

En **Costos de estudiar**, abre los datos ficticios. El ejercicio de Economía en Minnesota usa una estimación anual de GradBuddy. En la copia guardada, los costos suman 39.952 USD. Al descontar 26.280 de ayudas estimadas y 2.500 de aporte familiar, quedan 11.172 por financiar ese año. El presupuesto oficial puede variar.

Para practicar se inventan dos períodos iguales y ayudas sin restricciones. Si solo se descuentan matrícula y tasas, la mitad del excedente sería 3.652,50. Es un supuesto de clase. El servicio no confirma un reembolso ni su fecha. La actividad añade un segundo alquiler de 900 y mantiene los 980 iniciales con cualquier apoyo disponible ya incluido. Los pagos hasta el 1 de octubre suman 2.320. Prueba los botones de 1.340 y 1.339,99. El segundo deja un centavo sin cubrir incluso con la mejor fecha.

## Cómo conservar el trabajo

**Archivo → Guardar plan original · JSON** conserva los importes y fechas originales. Guarda antes de recargar. **Abrir un plan · JSON** permite probar los tres archivos de `examples`, incluido `mudanza.json`. El calendario ajustado y la contraoferta se pueden comparar sin modificar los datos originales. La tabla diaria permite incluir fechas sin movimientos y descargar las filas visibles en CSV. Para una copia en papel o PDF usa la opción de impresión de la vista que quieras compartir.

Los borradores, la fecha elegida con el selector y los acuerdos hipotéticos no quedan en el JSON. Los archivos son texto sin cifrar. Usa nombres genéricos y evita datos bancarios o personales. Es posible trabajar sin conexión con la copia descargada. Actualizar con GradBuddy es opcional, envía solo el perfil ficticio fijo y expone datos normales de conexión como la dirección IP. El cálculo del plan se realiza en la pestaña.
