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
