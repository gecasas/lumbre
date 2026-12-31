#!/bin/sh
# Todas las comprobaciones, de una en una para no llenar la memoria. Se pasan todas aunque falle alguna, y lo que diga la
# que falle se queda a la vista.
fallo=0
npm run -s tipos || { echo 'FALLAN LOS TIPOS'; fallo=1; }
npm run -s lint || { echo 'FALLA EL LINT'; fallo=1; }
npm run -s test || { echo 'FALLAN LOS TESTS'; fallo=1; }
npm run -s check:rust || { echo 'FALLAN LAS COMPROBACIONES DE RUST'; fallo=1; }
[ $fallo -eq 0 ] && echo 'Todo correcto.'
exit $fallo
