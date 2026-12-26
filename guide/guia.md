# Due Before Aid en español

[Abre el planificador en español](https://eazyhood.github.io/due-before-aid/?lang=es) o descomprime el kit, abre `index.html` y pulsa **ES**. En el repositorio, la página está en `docs/index.html`. El selector de idioma traduce los controles y los ejemplos. Los nombres que escribas en tu plan se conservan.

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

## Para usarlo con tus propios datos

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
