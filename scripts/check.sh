#!/bin/sh
# Todas las comprobaciones a la vez. Falla si falla cualquiera.
npm run -s tipos & tipos=$!
npm run -s lint & lint=$!
npm run -s test & tests=$!
npm run -s check:rust & rust=$!
fallo=0
wait $tipos || { echo 'FALLAN LOS TIPOS'; fallo=1; }
wait $lint || { echo 'FALLA EL LINT'; fallo=1; }
wait $tests || { echo 'FALLAN LOS TESTS'; fallo=1; }
wait $rust || { echo 'FALLAN LAS COMPROBACIONES DE RUST'; fallo=1; }
[ $fallo -eq 0 ] && echo 'Todo correcto.'
exit $fallo
