# Cómo se armó `src/vocabulario-ar.ts`

1. Se listaron las palabras del corpus del modelo de contexto (`model/contexto.bin.gz`) que el corrector marcaba.
2. Se sacaron las que están en el diccionario inglés, las que son una palabra conocida sin tilde y las pegadas.
3. Las que quedaron (20 apariciones o más) se revisaron una por una. Por defecto son nombre propio;
   en `c1.txt`…`c4.txt` están las excepciones: `R` descartada, `W` palabra común, `S` sigla, `B` marca con grafía propia.
4. `ce.txt`: lo rescatado entre las que coinciden con el inglés. `extra.txt`: préstamos, habla rioplatense,
   verbos (`V`), nombres, apellidos y marcas que no salen del corpus.
5. `generador.ts.txt` junta todo y solo agrega lo que el corrector todavía marca. Para correrlo: vaciar las
   listas de `src/vocabulario-ar.ts`, copiarlo a `test/` como `.test.ts` y pasarle la carpeta de trabajo en `SP`.

Para sumar palabras sueltas no hace falta nada de esto: van en `src/palabras-ar.ts`.

## Diarios (diciembre de 2026)

`src/vocabulario-diarios.ts` sale de 2.100 notas de Clarín, La Nación y El Economista: las palabras que el corrector
marcaba, clasificadas con su contexto. Con las mismas notas se midieron los umbrales de `src/context.ts`
(se le saca la tilde a cada palabra y se cuenta cuántas detecta) y salieron las listas de `src/tildes.ts`.
Las notas no se guardan en el repositorio.

## Argentinismos (diciembre de 2026)

`src/vocabulario-argentinismos.ts` sale de tres PDF que pasó Hernán: «Argentinismos aprobados recientemente por la Comisión
Habla de los argentinos», «Más palabras que se usan en la Argentina» y el *Diccionario del habla de los argentinos*. Este último
trae solo el estudio preliminar (hasta la página 73, escaneado): de ahí se tomaron únicamente las voces que cita.
Se sumaron las entradas, sus femeninos, plurales y conjugaciones, y las voces de los ejemplos que el corrector marcaba.

Quedaron afuera, porque taparían un error más común: `apropósito` (a propósito), `palto` (plato), `mansaje` (mensaje), `grilo`
(grillo), `naca` (nada), `narda` (nada), `pai` (país), `tuy` (muy), `game` (gane), `master` (máster), `cheno`, `fesa`, `isa`, `logi`, `man`, `cap`,
`pris`, `paragua` y los nombres propios en minúscula (`diego`, `cayetano`, `matienzo`, `chacabuco`, `solari`, `vejarano`, `bartolo`).
`telo`, `aceto`, `crosta` y `pari passu` valen solo en su frase (`enSuFrase`).
