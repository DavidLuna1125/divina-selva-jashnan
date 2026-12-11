/* ==========================================================================
   DIVINA SELVA JÁSHNAN · Lógica JavaScript
   --------------------------------------------------------------------------
   Temas del curso que se aplican en este archivo:
   - Variables con const y let, tipos de datos y operadores
   - Estructuras de control (if / else, switch)
   - Arrays y sus métodos: forEach, map, filter, reduce, find, includes, push
   - Objetos literales, arrays de objetos, propiedades y métodos
   - JSON.stringify y JSON.parse (guardado en localStorage)
   - Manipulación del DOM: createElement, append, remove, classList, style
   - Eventos: addEventListener, objeto event, preventDefault, stopPropagation,
     delegación (bubbling), eventos de ratón, teclado, táctiles y formularios
   - Asincronía: fetch, async/await, try/catch/finally (API de clima Open-Meteo)
   - Almacenamiento local de preferencias (tema y último filtro del catálogo)
   ========================================================================== */

'use strict';
/* --------------------------------------------------------------------------
   1. DATOS: array de objetos literales con la información de cada producto
   --------------------------------------------------------------------------
   Cada producto tiene:
   - precio: precio actual en pesos colombianos (null = precio a consultar)
   - completado: lista interna de los campos que NO venían en la descripción
     original de la marca y se redactaron a partir del producto y de fuentes
     generales. No se muestra en la página; sirve para revisarlos.
   -------------------------------------------------------------------------- */
const CONTACTO = {
  whatsapp: '573208828738',
  correo: 'divinaselvaputumayo@gmail.com'
};

const CATEGORIAS = {
  todos: 'Todos',
  jabones: 'Jabones medicinales',
  piel: 'Cuidado corporal',
  ambiente: 'Aromas y armonía',
  lista: 'Mi lista'
};

const PRODUCTOS = [
  /* ---------- Cuidado corporal ---------- */
  {
    id: 'unguento',
    nombre: 'Ungüento Mágico de Açaí',
    nombreCorto: 'Ungüento mágico',
    imagen: 'img/unguento-acai.jpeg',
    categoria: 'piel',
    gramaje: '30 g',
    momento: 'Solo en la noche',
    precio: 40000,
    destacado: true,
    resumen: 'Fórmula nutritiva y regeneradora con alta concentración antioxidante (antocianinas, vitamina E y omega 9) para revitalizar la piel durante la noche.',
    beneficios: [
      { titulo: 'Regenerador celular', texto: 'Repara tejidos y retrasa el envejecimiento.' },
      { titulo: 'Hidratación profunda', texto: 'Mantiene la elasticidad.' },
      { titulo: 'Calmante y antiinflamatorio', texto: 'Alivia irritaciones y enrojecimiento.' },
      { titulo: 'Cicatrizante natural', texto: 'Recupera grietas y piel apagada.' }
    ],
    usoEnPasos: false,
    uso: [
      { titulo: 'Frecuencia', texto: 'Exclusivamente por las noches sobre piel limpia.' },
      { titulo: 'Cantidad', texto: 'Únicamente la punta de la palita incluida.' },
      { titulo: 'Zonas', texto: 'Rostro, contorno de ojos, cuello y manos.' }
    ],
    ingredientes: ['Aceite de açaí', 'Aceite de mango', 'Manteca de cacao'],
    advertencia: 'Evitar exposición prolongada al sol tras su uso. Conservar en sitio fresco.',
    completado: []
  },
  {
    id: 'mantequilla-cacao',
    nombre: 'Mantequilla Corporal de Cacao y Plantas Medicinales',
    nombreCorto: 'Mantequilla corporal',
    imagen: 'img/productos/mantequilla-corporal-cacao.jpg',
    categoria: 'piel',
    gramaje: '',
    momento: 'Después del baño',
    precio: 25000,
    resumen: 'La riqueza de las mantecas vegetales y el poder de las plantas se unen en una preparación que nutre, suaviza y protege la piel.',
    beneficios: [
      { titulo: 'Nutrición', texto: 'Ayuda a mantener la piel suave y flexible.' },
      { titulo: 'Suavidad', texto: 'Deja una sensación sedosa y agradable al tacto.' },
      { titulo: 'Hidratación', texto: 'Ayuda a conservar la humedad natural de la piel.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Después del baño, seca la piel con suavidad dejándola apenas húmeda.' },
      { texto: 'Toma una pequeña cantidad y caliéntala entre las palmas hasta que se funda.' },
      { texto: 'Masajea en movimientos circulares sobre brazos, piernas y zonas secas como codos, rodillas y talones.' },
      { texto: 'Disfruta del ritual corporal: respira y deja que la piel la absorba unos minutos antes de vestirte.' }
    ],
    ingredientes: ['Manteca de cacao', 'Mantecas vegetales', 'Plantas medicinales'],
    advertencia: 'Uso externo. Puede ablandarse con el calor: guárdala tapada en un lugar fresco y seco. Si aparece irritación, suspende el uso.',
    completado: ['uso (pasos 1 a 3)', 'ingredientes (detalle)', 'advertencia']
  },
  {
    id: 'unguento-articular',
    nombre: 'Ungüento para Dolores Articulares',
    nombreCorto: 'Ungüento articular',
    imagen: 'img/productos/unguento-dolores-articulares.jpg',
    categoria: 'piel',
    gramaje: '',
    momento: 'Después de la jornada',
    precio: 20000,
    resumen: 'Elaborado artesanalmente con caléndula, romero, menta y aceites esenciales. Ideal para masajear músculos y articulaciones después de una larga jornada de trabajo o de la actividad física, brindando una agradable sensación de alivio y bienestar.',
    beneficios: [
      { titulo: 'Alivio', texto: 'Brinda una sensación de descanso en músculos y articulaciones cansados.' },
      { titulo: 'Efecto frío-calor', texto: 'La menta y el romero refrescan y relajan la zona durante el masaje.' },
      { titulo: 'Caléndula', texto: 'Cuida y suaviza la piel mientras masajeas.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Aplica una pequeña cantidad sobre la piel limpia y seca de la zona a tratar.' },
      { texto: 'Masajea en círculos durante 3 a 5 minutos hasta que se absorba.' },
      { texto: 'Repite hasta 3 veces al día, en especial después del trabajo o el ejercicio.' },
      { texto: 'Lava tus manos después de aplicarlo.' }
    ],
    ingredientes: ['Caléndula', 'Romero', 'Menta', 'Aceites esenciales'],
    advertencia: 'Uso externo. No aplicar sobre heridas abiertas, ojos ni mucosas. No usar en niños pequeños ni durante el embarazo sin consultar a un profesional de la salud. No reemplaza un tratamiento médico.',
    completado: ['beneficios', 'uso', 'advertencia']
  },
  {
    id: 'desodorante',
    nombre: 'Desodorante Natural de Plantas Medicinales',
    nombreCorto: 'Desodorante natural',
    imagen: 'img/productos/desodorante-natural.jpg',
    categoria: 'piel',
    gramaje: '50 g',
    momento: 'Cada mañana',
    precio: 20000,
    resumen: 'Elaborado con plantas medicinales, aceites esenciales y zinc, ayuda a controlar el mal olor y mantener las axilas frescas, suaves y cuidadas de forma natural.',
    beneficios: [
      { titulo: 'Control del olor', texto: 'El zinc y la arcilla ayudan a neutralizar el mal olor.' },
      { titulo: 'Piel cuidada', texto: 'La manteca de cacao y el karité suavizan las axilas.' },
      { titulo: 'Frescura natural', texto: 'Aceites esenciales con aroma limpio y suave.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Aplica sobre las axilas limpias y secas.' },
      { texto: 'Toma con la yema de los dedos una porción del tamaño de una lenteja por axila.' },
      { texto: 'Extiende hasta que se absorba; se funde con el calor de la piel.' },
      { texto: 'Si sudas mucho, puedes aplicar otra vez durante el día.' }
    ],
    ingredientes: ['Manteca de cacao', 'Manteca de karité', 'Zinc', 'Arcilla', 'Aceites esenciales'],
    advertencia: 'No aplicar justo después de depilar o rasurar, ni sobre piel irritada. Es un desodorante natural, no un antitranspirante: no bloquea el sudor.',
    completado: ['beneficios', 'uso', 'advertencia', 'ingredientes y gramaje tomados de la etiqueta de la foto']
  },
  {
    id: 'balsamo-labial',
    nombre: 'Bálsamo Labial de Açaí',
    nombreCorto: 'Bálsamo labial',
    imagen: 'img/productos/balsamo-labial-acai.jpg',
    categoria: 'piel',
    gramaje: '',
    momento: 'Cada 2 horas',
    precio: 15000,
    resumen: 'Nutrición y suavidad en cada aplicación. Elaborado con açaí y mantecas vegetales, ayuda a hidratar, proteger y revitalizar los labios, y a sanar labios agrietados y resecos por el frío.',
    beneficios: [
      { titulo: 'Hidratación', texto: 'Mantecas vegetales que nutren y suavizan los labios.' },
      { titulo: 'Reparación', texto: 'Ayuda a sanar labios agrietados y resecos por el frío.' },
      { titulo: 'Antioxidante', texto: 'El açaí protege y revitaliza.' }
    ],
    usoEnPasos: false,
    uso: [
      { titulo: 'Cuándo', texto: 'Cada 2 horas o cada vez que sientas los labios secos.' },
      { titulo: 'Cómo', texto: 'Toma una pequeña cantidad con la yema del dedo y extiéndela sobre los labios limpios.' },
      { titulo: 'Extra', texto: 'Antes de dormir, aplica una capa generosa para una nutrición más profunda.' }
    ],
    ingredientes: ['Aceite de açaí', 'Mantecas vegetales'],
    advertencia: 'Usa siempre el dedo limpio. Conservar tapado y lejos del calor directo.',
    completado: ['beneficios (títulos)', 'uso (cómo y extra)', 'advertencia', 'nombre (el documento no traía título)', 'ingrediente escrito como aceite de açaí']
  },
  {
    id: 'balsamo-capilar',
    nombre: 'Ritual de Açaí - Bálsamo Capilar',
    nombreCorto: 'Bálsamo capilar',
    imagen: 'img/productos/balsamo-capilar-acai.jpg',
    categoria: 'piel',
    gramaje: '200 g',
    momento: '20 a 30 min antes del lavado',
    precio: 40000,
    destacado: true,
    resumen: 'Hecho despacio, honrando la sabiduría de nuestras plantas: una dosis pura de nutrientes con açaí, ajonjolí, ricino, linaza y guayusa, abrazada por hidrolatos y el toque fresco del aceite esencial de romero, para nutrir, devolver la fuerza y cuidar tu cabello.',
    beneficios: [
      { titulo: 'Nutrición profunda', texto: 'Aceites concentrados que alimentan la fibra capilar.' },
      { titulo: 'Fuerza', texto: 'Ayuda a renovar la fuerza natural de tu cabello.' },
      { titulo: 'Brillo y suavidad', texto: 'Cabello sedoso, manejable, lleno de vida y con brillo natural.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Con el cabello seco o apenas húmedo, sepáralo por secciones.' },
      { texto: 'Aplica el bálsamo de medios a puntas y masajea también el cuero cabelludo.' },
      { texto: 'Déjalo actuar mínimo 20 minutos (de 25 a 30 minutos, la nutrición es aún más profunda).' },
      { texto: 'Lava como de costumbre y siente el cambio.' }
    ],
    ingredientes: ['Aceite de açaí', 'Ajonjolí', 'Ricino', 'Linaza', 'Guayusa', 'Hidrolatos', 'Romero'],
    advertencia: 'Uso externo. Evitar el contacto con los ojos. Para una frecuencia recomendada, úsalo 1 o 2 veces por semana.',
    completado: ['uso (pasos 1 y 2)', 'advertencia y frecuencia', 'gramaje tomado de la etiqueta de la foto', 'ingrediente escrito como aceite de açaí']
  },

  /* ---------- Jabones medicinales ---------- */
  {
    id: 'jabon',
    nombre: 'Jabón Medicinal de Açaí',
    nombreCorto: 'Jabón de açaí',
    imagen: 'img/jabon-acai.jpeg',
    categoria: 'jabones',
    gramaje: '60 g',
    momento: 'Mañana y noche',
    precio: 10000,
    resumen: 'Limpieza botánica suave que exfolia, retira células muertas e impurezas, brindando nutrición e iluminación natural al rostro.',
    beneficios: [
      { titulo: 'Exfoliación vegetal', texto: 'Elimina suavemente impurezas acumuladas.' },
      { titulo: 'Antioxidante', texto: 'Protege del estrés oxidativo diario.' },
      { titulo: 'Textura tersa', texto: 'Sensación de suavidad y vitalidad.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Lavar previamente las manos y generar abundante espuma.' },
      { texto: 'Masajear el rostro suavemente por 1 minuto.' },
      { texto: 'Dejar actuar 2 minutos y enjuagar con agua abundante.' },
      { texto: 'Aplicar hidratante y protector solar.' }
    ],
    ingredientes: ['Pulpa de açaí', 'Aceite de açaí', 'Manteca de cacao'],
    advertencia: 'Guardar en jabonera con buen drenaje, sin humedad excesiva.',
    completado: []
  },
  {
    id: 'jabon-sangre-drago',
    nombre: 'Jabón de Sangre de Drago',
    nombreCorto: 'Jabón sangre de drago',
    imagen: 'img/productos/jabon-sangre-de-drago.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: 'Mañana y noche',
    precio: 15000,
    destacado: true,
    resumen: 'Jabón con la resina del árbol amazónico de sangre de drago (Croton lechleri), usada por generaciones para cuidar la piel. Hidrata y nutre gracias a sus aceites y mantecas vegetales.',
    beneficios: [
      { titulo: 'Cicatrizante y regenerador', texto: 'Ayuda a la reparación de la piel dañada o con pequeñas heridas.' },
      { titulo: 'Antioxidante', texto: 'Protege la piel del estrés oxidativo.' },
      { titulo: 'Antiinflamatorio natural', texto: 'Alivia irritaciones, cortes y pequeñas inflamaciones.' },
      { titulo: 'Hidratante y nutritivo', texto: 'Gracias a sus aceites y mantecas vegetales.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Humedece la piel y frota el jabón entre tus manos hasta hacer espuma.' },
      { texto: 'Aplica la espuma con masajes suaves en el rostro o el cuerpo.' },
      { texto: 'Deja actuar 1 a 2 minutos y enjuaga con agua tibia.' },
      { texto: 'Seca a toques, sin frotar.' }
    ],
    ingredientes: ['Sangre de drago', 'Aceites vegetales', 'Mantecas vegetales'],
    advertencia: 'Uso externo. No reemplaza la atención médica de heridas profundas. Guardar en jabonera con buen drenaje.',
    completado: ['resumen', 'uso', 'advertencia']
  },
  {
    id: 'jabon-manzanilla-carbon',
    nombre: 'Jabón Medicinal de Manzanilla y Carbón Activado',
    nombreCorto: 'Jabón manzanilla y carbón',
    imagen: 'img/productos/jabon-manzanilla-carbon.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: 'Mañana y noche',
    precio: 15000,
    resumen: 'Una combinación natural que purifica y limpia profundamente la piel. El carbón activado ayuda a retirar impurezas y absorber el exceso de grasa, mientras la manzanilla aporta sus propiedades calmantes y suavizantes.',
    beneficios: [
      { titulo: 'Limpieza profunda', texto: 'El carbón activado retira impurezas y absorbe el exceso de grasa.' },
      { titulo: 'Calma', texto: 'La manzanilla suaviza y calma la piel.' },
      { titulo: 'Sin resequedad', texto: 'Deja la piel fresca, limpia y suave.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Humedece el rostro o el cuerpo con agua tibia.' },
      { texto: 'Haz espuma entre tus manos y masajea en círculos, insistiendo en las zonas grasas.' },
      { texto: 'Deja actuar 1 minuto y enjuaga con abundante agua.' },
      { texto: 'Termina con tu hidratante habitual.' }
    ],
    ingredientes: ['Manzanilla', 'Carbón activado', 'Aceites vegetales'],
    advertencia: 'Evitar el contacto con los ojos. Ideal para piel mixta o grasa; en piel muy seca úsalo una vez al día.',
    completado: ['beneficios (títulos)', 'uso', 'advertencia', 'ingrediente: aceites vegetales']
  },
  {
    id: 'jabon-canela-naranja',
    nombre: 'Jabón Medicinal de Canela y Naranja',
    nombreCorto: 'Jabón canela y naranja',
    imagen: 'img/productos/jabon-canela-naranja.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: 'Diario, en la ducha',
    precio: 13000,
    resumen: 'Un jabón ritual hecho con el poder vibrante de la canela y la dulzura solar de la naranja. Juntas crean una alquimia que despierta los sentidos, armoniza la energía y deja la piel suave, perfumada y revitalizada.',
    beneficios: [
      { titulo: 'Canela', texto: 'Cálida y estimulante: activa la circulación, combate bacterias y reconforta el cuerpo.' },
      { titulo: 'Naranja', texto: 'Cítrica y luminosa: limpia profundamente, tonifica la piel y eleva el ánimo.' },
      { titulo: 'Saber ancestral', texto: 'Elaborado con plantas medicinales que honran la conexión con la Tierra.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Humedece la piel y frota el jabón hasta lograr una espuma aromática.' },
      { texto: 'Masajea el cuerpo respirando su aroma cálido y cítrico.' },
      { texto: 'Enjuaga con abundante agua.' }
    ],
    ingredientes: ['Canela', 'Naranja', 'Plantas medicinales'],
    advertencia: 'La canela puede ser intensa en piel sensible: prueba primero en una zona pequeña. Evitar el contacto con los ojos.',
    completado: ['uso', 'advertencia']
  },
  {
    id: 'jabon-miel-arroz',
    nombre: 'Jabón Medicinal de Miel de Abeja, Arroz y Albahaca',
    nombreCorto: 'Jabón miel y arroz',
    imagen: 'img/productos/jabon-miel-arroz-albahaca.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: 'Mañana y noche',
    precio: 13000,
    resumen: 'La combinación del arroz y la miel de abeja brinda un cuidado especial para la piel, ayudando a mantenerla suave, hidratada y con una apariencia luminosa.',
    beneficios: [
      { titulo: 'Limpieza suave', texto: 'Ayuda a retirar impurezas sin maltratar la piel.' },
      { titulo: 'Textura', texto: 'Contribuye a una piel más suave y tersa.' },
      { titulo: 'Tono uniforme', texto: 'Ayuda a mejorar la apariencia del tono desigual de la piel.' },
      { titulo: 'Luminosidad', texto: 'Aporta suavidad y luminosidad para una piel de aspecto más uniforme.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Humedece el rostro con agua tibia.' },
      { texto: 'Haz espuma entre tus manos y masajea suavemente por 1 minuto.' },
      { texto: 'Enjuaga y seca a toques.' },
      { texto: 'De día, aplica protector solar para cuidar el tono de tu piel.' }
    ],
    ingredientes: ['Miel de abeja', 'Arroz', 'Albahaca'],
    advertencia: 'No usar si tienes alergia a los productos de la colmena.',
    completado: ['beneficios (títulos)', 'uso', 'advertencia']
  },
  {
    id: 'jabon-amapola-sabila',
    nombre: 'Jabón Medicinal de Semillas de Amapola y Sábila',
    nombreCorto: 'Jabón amapola y sábila',
    imagen: 'img/productos/jabon-amapola-sabila.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: '2 a 3 veces por semana',
    precio: 15000,
    resumen: 'Jabón exfoliante con semillas de amapola y sábila que renueva la superficie de la piel y la deja hidratada, fresca y con una textura más lisa.',
    beneficios: [
      { titulo: 'Exfoliación', texto: 'Las semillas de amapola ayudan a retirar células muertas de la superficie de la piel.' },
      { titulo: 'Hidratación', texto: 'La sábila contribuye a mantener la piel suave y acondicionada.' },
      { titulo: 'Frescura', texto: 'Brinda una agradable sensación de limpieza y bienestar.' },
      { titulo: 'Suavidad', texto: 'Ayuda a mejorar la textura de la piel, dejándola más lisa y cuidada.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Humedece la piel y pasa el jabón directamente con movimientos circulares suaves.' },
      { texto: 'Insiste en codos, rodillas y talones; en el rostro, hazlo con más delicadeza.' },
      { texto: 'Enjuaga con abundante agua y aplica hidratante.' }
    ],
    ingredientes: ['Semillas de amapola', 'Sábila'],
    advertencia: 'No exfoliar piel irritada, quemada por el sol o con heridas. No usar más de 3 veces por semana en el rostro.',
    completado: ['resumen', 'uso', 'advertencia', 'momento']
  },
  {
    id: 'jabon-curcuma',
    nombre: 'Jabón Medicinal de Cúrcuma',
    nombreCorto: 'Jabón de cúrcuma',
    imagen: 'img/productos/jabon-curcuma.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: 'Mañana y noche',
    precio: 15000,
    resumen: 'Jabón con cúrcuma, la raíz dorada conocida por su poder antioxidante, para pieles grasas o con tendencia a barritos que buscan una apariencia más limpia, uniforme y luminosa.',
    beneficios: [
      { titulo: 'Control de grasa', texto: 'Ayuda a retirar el exceso de grasa y las impurezas.' },
      { titulo: 'Piel con barritos', texto: 'Ideal para pieles con tendencia a barritos y espinillas.' },
      { titulo: 'Luminosidad', texto: 'Contribuye a una apariencia más uniforme y luminosa.' },
      { titulo: 'Frescura', texto: 'Deja una agradable sensación de limpieza.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Humedece el rostro con agua tibia y haz espuma entre tus manos.' },
      { texto: 'Masajea suavemente por 1 minuto, en especial en la zona T.' },
      { texto: 'Enjuaga con abundante agua y seca a toques.' }
    ],
    ingredientes: ['Cúrcuma'],
    advertencia: 'La cúrcuma puede teñir de amarillo toallas y jaboneras claras. Evitar el contacto con los ojos.',
    completado: ['resumen', 'beneficios (títulos)', 'uso', 'advertencia']
  },
  {
    id: 'jabon-yage',
    nombre: 'Jabón Medicinal de Yagé',
    nombreCorto: 'Jabón de yagé',
    imagen: 'img/productos/jabon-yage.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: 'En tus rituales de limpieza',
    precio: 15000,
    resumen: 'Inspirado en la riqueza botánica de nuestra Amazonía y en los saberes ancestrales que honran las plantas como parte de la vida.',
    beneficios: [
      { titulo: 'Limpieza', texto: 'Limpia suavemente la piel y ayuda a retirar impurezas.' },
      { titulo: 'Bienestar', texto: 'Brinda una sensación de frescura y bienestar.' },
      { titulo: 'Renovación', texto: 'Ideal para acompañar rituales personales de limpieza energética y renovación interior.' },
      { titulo: 'Conexión', texto: 'Invita a un momento de conexión con la naturaleza, la intención y la memoria ancestral.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Antes del baño, tómate un momento para respirar y poner una intención.' },
      { texto: 'Haz espuma y lava el cuerpo de la cabeza hacia los pies.' },
      { texto: 'Enjuaga con abundante agua, dejando ir lo que ya no necesitas.' }
    ],
    ingredientes: ['Yagé', 'Aceites vegetales'],
    advertencia: 'Uso externo exclusivamente. Evitar el contacto con los ojos.',
    completado: ['beneficios (títulos)', 'uso', 'advertencia', 'ingrediente: aceites vegetales']
  },
  {
    id: 'jabon-romero',
    nombre: 'Jabón Medicinal de Romero',
    nombreCorto: 'Jabón de romero',
    imagen: 'img/productos/jabon-romero.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: 'Cabello y cuerpo',
    precio: 15000,
    resumen: 'Romero: planta medicinal y ancestral, reconocida por su fuerza, aroma y vitalidad. Tradicionalmente asociada con la protección y la renovación, ayuda a cuidar el cabello, revitalizar el cuero cabelludo y brindar frescura a la piel.',
    beneficios: [
      { titulo: 'Cabello', texto: 'Ayuda a cuidar el cabello y revitalizar el cuero cabelludo.' },
      { titulo: 'Frescura', texto: 'Su aroma herbal brinda frescura a la piel.' },
      { titulo: 'Protección', texto: 'Planta tradicionalmente asociada con la protección y la renovación.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Para el cabello: humedécelo, frota el jabón directamente sobre el cuero cabelludo y haz espuma.' },
      { texto: 'Masajea con las yemas de los dedos durante 2 minutos.' },
      { texto: 'Enjuaga muy bien con abundante agua.' },
      { texto: 'También puedes usarlo en el cuerpo como jabón de baño diario.' }
    ],
    ingredientes: ['Romero', 'Aceites vegetales'],
    advertencia: 'Evitar el contacto con los ojos. Guardar en jabonera con buen drenaje.',
    completado: ['beneficios', 'uso', 'advertencia', 'ingrediente: aceites vegetales']
  },
  {
    id: 'jabon-canela-sal',
    nombre: 'Jabón Medicinal de Canela, Sal Marina y Anís',
    nombreCorto: 'Jabón canela y sal',
    imagen: 'img/productos/jabon-canela-sal-anis.jpg',
    categoria: 'jabones',
    gramaje: '',
    momento: '2 a 3 veces por semana',
    precio: 15000,
    resumen: 'Jabón exfoliante con sal marina, canela y anís. La sal renueva y suaviza la piel, la canela aporta calidez y activa la circulación, y el anís regala un aroma dulce que relaja los sentidos.',
    beneficios: [
      { titulo: 'Exfoliación', texto: 'Los cristales de sal marina ayudan a retirar células muertas.' },
      { titulo: 'Circulación', texto: 'La canela aporta una sensación cálida y estimulante.' },
      { titulo: 'Aroma relajante', texto: 'El anís envuelve el baño en un aroma dulce y reconfortante.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Humedece la piel del cuerpo con agua tibia.' },
      { texto: 'Pasa el jabón con movimientos circulares suaves, sin presionar.' },
      { texto: 'Deja actuar la espuma 1 minuto y enjuaga.' },
      { texto: 'Aplica una crema o mantequilla corporal para hidratar.' }
    ],
    ingredientes: ['Canela', 'Sal marina', 'Anís'],
    advertencia: 'Solo para el cuerpo; no usar en el rostro ni sobre heridas, piel recién depilada o irritada.',
    completado: ['resumen', 'beneficios', 'uso', 'advertencia', 'momento (el documento no traía descripción)']
  },

  /* ---------- Aromas y armonía ---------- */
  {
    id: 'vela',
    nombre: 'Vela Aromática Ritual',
    nombreCorto: 'Vela aromática',
    imagen: 'img/vela-aromatica.jpeg',
    categoria: 'ambiente',
    gramaje: '90 g',
    momento: 'Durante el ritual',
    precio: 7000,
    resumen: 'Vela artesanal a base de ceras naturales y esencia de manzanilla, creada para armonizar el ambiente durante tu ritual.',
    beneficios: [
      { titulo: 'Armonización', texto: 'Crea una atmósfera tranquila e íntima.' },
      { titulo: 'Aceite de manzanilla', texto: 'Favorece la reducción del estrés.' },
      { titulo: 'Quemado limpio', texto: 'Ceras puras sin toxinas ni humo denso.' }
    ],
    usoEnPasos: false,
    uso: [
      { titulo: 'Cuándo', texto: 'Mientras realizas el ritual de cuidado o en momentos de descanso personal.' },
      { titulo: 'Dónde', texto: 'En un espacio cómodo y ventilado.' }
    ],
    ingredientes: ['Cera vegetal', 'Cera de abeja', 'Aceite de manzanilla'],
    advertencia: 'No dejar encendida cerca de niños, mascotas ni materiales inflamables.',
    completado: []
  },
  {
    id: 'armonizador',
    nombre: 'Armonizador de Plantas Medicinales',
    nombreCorto: 'Armonizador de plantas',
    imagen: 'img/productos/armonizador-plantas.jpg',
    categoria: 'ambiente',
    gramaje: '',
    momento: 'Al final del día',
    precio: 25000,
    resumen: 'Bruma ancestral, una sinergia herbal de romero, albahaca, anís y menta formulada para liberar tensiones acumuladas y devolverle la serenidad a tu cuerpo, tu mente y tu espacio.',
    beneficios: [
      { titulo: 'Libera tensiones', texto: 'Alivia la carga del día cuando el cansancio o el estrés se sienten pesados.' },
      { titulo: 'Enraíza', texto: 'En la planta de los pies, afloja el cuerpo antes de descansar.' },
      { titulo: 'Armoniza', texto: 'Limpia, equilibra y armoniza tu energía y tu espacio.' }
    ],
    usoEnPasos: true,
    uso: [
      { texto: 'Agita el frasco antes de usar.' },
      { texto: 'Rocía unas atomizaciones en la espalda y en la planta de los pies, o alrededor del cuerpo y del ambiente.' },
      { texto: 'Haz un suave masaje circular en la zona.' },
      { texto: 'Inhala profundamente su aroma herbal y permite que la serenidad de las plantas haga su trabajo.' }
    ],
    ingredientes: ['Romero', 'Albahaca', 'Anís', 'Menta', 'Aceites esenciales'],
    advertencia: 'Uso externo. No rociar en el rostro ni cerca de los ojos. Mantener fuera del alcance de los niños.',
    completado: ['paso 1 (agitar)', 'advertencia']
  },
  {
    id: 'aceite-citronela',
    nombre: 'Aceite Esencial de Citronela',
    nombreCorto: 'Aceite de citronela',
    imagen: 'img/productos/aceite-citronela.jpg',
    categoria: 'ambiente',
    gramaje: '10 ml',
    momento: 'Cuando lo necesites',
    precio: 60000,
    resumen: 'Esencia ancestral de armonía, amor y buena energía. Desde los saberes transmitidos por nuestras abuelas, la citronela se asocia con la renovación de las energías, la alegría y la apertura del corazón.',
    beneficios: [
      { titulo: 'Buena energía', texto: 'Renueva el ambiente para recibir cada día con pensamientos positivos.' },
      { titulo: 'Amor', texto: 'Simboliza el cariño, la dulzura y la disposición para recibir y compartir amor.' },
      { titulo: 'Armonía', texto: 'Acompaña momentos de tranquilidad, equilibrio y conexión interior.' },
      { titulo: 'Espacios renovados', texto: 'Llena el entorno de una fragancia fresca que invita a la alegría.' }
    ],
    usoEnPasos: false,
    uso: [
      { titulo: 'Ritual de las abuelas', texto: 'Usa su aroma como parte de un momento especial, acompañando tus intenciones de amor, armonía y buenos pensamientos.' },
      { titulo: 'En la piel', texto: 'Desliza el roll-on en muñecas o cuello y respira su aroma.' },
      { titulo: 'En el ambiente', texto: 'Pon unas gotas en un difusor o en un pañuelo cerca de ti.' }
    ],
    ingredientes: ['Aceite esencial de citronela'],
    advertencia: 'Haz una prueba en una zona pequeña de la piel antes del primer uso. Evitar los ojos y las mucosas. No usar en niños pequeños ni durante el embarazo sin consultar a un profesional de la salud.',
    completado: ['uso (en la piel y en el ambiente; la foto muestra un roll-on)', 'advertencia']
  }
];

/* --------------------------------------------------------------------------
   1b. COMBINACIONES: "Rituales de la selva"
   --------------------------------------------------------------------------
   Para agregar una combinación nueva basta con copiar un objeto de este
   arreglo y cambiar sus datos. Cada paso apunta a un producto por su id.
   El temporizador es opcional: si una combinación no lo necesita, se borra.
   -------------------------------------------------------------------------- */
const COMBINACIONES = [
  {
    id: 'ritual-acai',
    nombre: 'Ritual de Açaí',
    lema: 'Bienestar facial en tres pasos',
    resumen: 'Tres pasos integrados para transformar el cuidado diario en un momento de conexión con la naturaleza del Putumayo.',
    especificaciones: [
      { icono: 'fa-solid fa-box-open', titulo: 'Incluye', texto: 'Vela aromática, jabón medicinal de açaí y ungüento mágico' },
      { icono: 'fa-regular fa-clock', titulo: 'Duración', texto: '15 a 20 minutos' },
      { icono: 'fa-solid fa-calendar-days', titulo: 'Frecuencia', texto: 'Pasos 1 y 2 mañana y noche; paso 3 solo en la noche' },
      { icono: 'fa-solid fa-spa', titulo: 'Ideal para', texto: 'Piel del rostro apagada, cansada o que necesita nutrición' }
    ],
    completado: ['especificaciones: duración e ideal para'],
    pasos: [
      {
        producto: 'vela',
        fase: 'Ambientación',
        icono: 'fa-solid fa-fire-flame-curved',
        titulo: 'Armoniza con la Vela Aromática',
        corto: 'Prepara el espacio, reduce el estrés y abre los sentidos.',
        texto: 'Enciende la vela de ceras vegetales y manzanilla en un lugar tranquilo. Prepara el espacio, reduce el estrés y abre los sentidos.'
      },
      {
        producto: 'jabon',
        fase: 'Limpieza y exfoliación',
        icono: 'fa-solid fa-soap',
        titulo: 'Renueva con el Jabón de Açaí',
        corto: 'Limpieza suave que retira impurezas. Mañana y noche.',
        texto: 'Genera espuma en tus manos, masajea el rostro circularmente durante 1 minuto y deja actuar 2 minutos antes de enjuagar con abundante agua.'
      },
      {
        producto: 'unguento',
        fase: 'Nutrición nocturna',
        icono: 'fa-solid fa-moon',
        titulo: 'Repara con el Ungüento Mágico',
        corto: 'Una pequeña porción sobre piel limpia, solo en la noche.',
        texto: 'Toma solo una pequeña porción con la punta de la palita y distribúyela suavemente sobre el rostro, el contorno de ojos, el cuello y las manos.'
      }
    ],
    temporizador: {
      paso: 2,
      texto: 'El jabón de açaí funciona mejor con los tiempos correctos: masajea el rostro en círculos durante 1 minuto y deja actuar 2 minutos antes de enjuagar. Presiona iniciar y el temporizador te avisa cuándo cambiar.',
      instrucciones: [
        'Lava tus manos y genera abundante espuma.',
        'Inicia el temporizador y masajea en círculos.',
        'Cuando cambie la fase, deja actuar sin frotar.',
        'Al terminar, enjuaga con abundante agua.'
      ],
      fases: [
        { nombre: 'Masaje circular', segundos: 60 },
        { nombre: 'Dejar actuar', segundos: 120 }
      ],
      final: 'Enjuaga con agua'
    }
  }
];

/* --------------------------------------------------------------------------
   CONEXIÓN CON EL SERVIDOR (API)
   --------------------------------------------------------------------------
   Los datos de arriba son el respaldo: el sitio funciona aunque el servidor
   esté apagado o dormido. Cuando la API responde, sus datos (los que edita la
   administradora en el panel) reemplazan a los de este archivo.
   Después de publicar la API en Render, pega aquí su dirección, por ejemplo:
   const API_URL = 'https://api.divinaselva.com';
   -------------------------------------------------------------------------- */
const API_URL = 'https://api.divinaselva.com';
const CLAVE_CATALOGO = 'divinaSelva:catalogo';
let catalogoAplicado = '';

// Copia los datos de la API dentro de los arreglos que usa todo el sitio
function aplicarCatalogo(datos) {
  if (!datos || !Array.isArray(datos.productos) || datos.productos.length === 0) return false;

  const productos = datos.productos.map((producto) => ({
    ...producto,
    imagen: producto.imagen || 'img/logo.png',
    beneficios: producto.beneficios || [],
    uso: producto.uso || [],
    ingredientes: producto.ingredientes || [],
    completado: []
  }));
  PRODUCTOS.splice(0, PRODUCTOS.length, ...productos);

  const ids = new Set(productos.map((producto) => producto.id));
  const combinaciones = (datos.combinaciones || [])
    .map((combinacion) => ({ ...combinacion, pasos: combinacion.pasos.filter((paso) => ids.has(paso.producto)) }))
    .filter((combinacion) => combinacion.pasos.length > 0);
  COMBINACIONES.splice(0, COMBINACIONES.length, ...combinaciones);

  // Categorías: "Todos" primero, luego las del panel y "Mi lista" al final
  const lista = CATEGORIAS.lista;
  Object.keys(CATEGORIAS).forEach((clave) => delete CATEGORIAS[clave]);
  CATEGORIAS.todos = 'Todos';
  (datos.categorias || []).forEach((categoria) => { CATEGORIAS[categoria.id] = categoria.nombre; });
  CATEGORIAS.lista = lista;

  if (datos.negocio?.whatsapp) CONTACTO.whatsapp = datos.negocio.whatsapp;
  if (datos.negocio?.correo) CONTACTO.correo = datos.negocio.correo;
  catalogoAplicado = JSON.stringify(datos.productos) + JSON.stringify(datos.combinaciones) + JSON.stringify(datos.categorias);
  return true;
}

// Al abrir la página se usan los datos de la visita anterior (se ven al instante)
if (API_URL) {
  try {
    aplicarCatalogo(JSON.parse(localStorage.getItem(CLAVE_CATALOGO)));
  } catch (error) { /* sin datos guardados: se usan los de este archivo */ }
}

// fetch con tiempo máximo de espera
async function pedirApi(ruta, opciones = {}, segundos = 60) {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), segundos * 1000);
  try {
    const respuesta = await fetch(`${API_URL}/api${ruta}`, { ...opciones, signal: control.signal });
    const cuerpo = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
      const error = new Error(cuerpo.detalles?.[0]?.mensaje || cuerpo.error || 'No se pudo completar la solicitud.');
      error.estado = respuesta.status;
      throw error;
    }
    return cuerpo;
  } finally {
    clearTimeout(temporizador);
  }
}

// Despierta el servidor (en el plan gratis se duerme tras 15 minutos sin visitas)
let despertado = false;
function despertarServidor() {
  if (!API_URL || despertado) return;
  despertado = true;
  pedirApi('/salud', {}, 60).catch(() => { despertado = false; });
}

/* --------------------------------------------------------------------------
   2. UTILIDADES
   -------------------------------------------------------------------------- */
const $ = (selector, contexto = document) => contexto.querySelector(selector);
const $$ = (selector, contexto = document) => Array.from(contexto.querySelectorAll(selector));

/**
 * Crea un elemento del DOM con clase, texto, atributos e hijos.
 * Ejemplo: crear('p', { clase: 'small', texto: 'Hola' })
 */
function crear(etiqueta, opciones = {}, hijos = []) {
  const elemento = document.createElement(etiqueta);
  if (opciones.clase) elemento.className = opciones.clase;
  if (opciones.texto !== undefined) elemento.textContent = opciones.texto;
  if (opciones.atributos) {
    Object.entries(opciones.atributos).forEach(([nombre, valor]) => elemento.setAttribute(nombre, valor));
  }
  hijos.forEach((hijo) => {
    if (hijo) elemento.append(hijo);
  });
  return elemento;
}

const icono = (clases) => crear('i', { clase: clases, atributos: { 'aria-hidden': 'true' } });

// Quita tildes y pasa a minúsculas: "Açaí" -> "acai" (para buscar sin importar tildes)
const normalizar = (texto) => texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const buscarProducto = (id) => PRODUCTOS.find((producto) => producto.id === id);
const buscarCombinacion = (id) => COMBINACIONES.find((combinacion) => combinacion.id === id);

// Combinaciones en las que aparece un producto (filter + some)
const combinacionesDe = (id) =>
  COMBINACIONES.filter((combinacion) => combinacion.pasos.some((paso) => paso.producto === id));

// 25000 -> "$25.000" (formato de pesos colombianos)
const formatoPrecio = (valor) => `$${Number(valor).toLocaleString('es-CO')}`;

// ['a', 'b', 'c'] -> "a, b y c"
const unirLista = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;

// Etiquetas de precio y peso (si un dato no existe, no se muestra)
function crearPrecio(producto) {
  if (!producto.precio) {
    return crear('p', { clase: 'precio' }, [crear('span', { clase: 'precio-consultar', texto: 'Precio a consultar' })]);
  }
  const hijos = [crear('strong', { texto: formatoPrecio(producto.precio) })];
  return crear('p', { clase: 'precio' }, hijos);
}

function crearDatosProducto(producto) {
  const datos = crear('div', { clase: 'datos-producto' });
  if (producto.gramaje) {
    datos.append(crear('span', { clase: 'dato' }, [icono('fa-solid fa-weight-hanging'), document.createTextNode(producto.gramaje)]));
  }
  datos.append(crear('span', { clase: 'dato verde' }, [icono('fa-regular fa-clock'), document.createTextNode(producto.momento)]));
  return datos;
}

const hayBootstrap = () => typeof window.bootstrap !== 'undefined';

// Arma un enlace de WhatsApp o correo con el texto ya escrito
const enlaceWhatsapp = (texto) => `https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(texto)}`;
const enlaceCorreo = (asunto, cuerpo) =>
  `mailto:${CONTACTO.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;

/* --------------------------------------------------------------------------
   3. AVISOS FLOTANTES (crear y eliminar elementos del DOM)
   -------------------------------------------------------------------------- */
function mostrarAviso(texto, claseIcono = 'fa-solid fa-circle-check') {
  const zona = $('#zonaAvisos');
  if (!zona) return;

  // Máximo 3 avisos a la vez: si hay más, elimina el más antiguo
  if (zona.children.length >= 3) zona.firstElementChild.remove();

  const aviso = crear('div', { clase: 'aviso' }, [icono(claseIcono), crear('span', { texto })]);
  zona.append(aviso);

  setTimeout(() => {
    aviso.classList.add('saliendo');
    setTimeout(() => aviso.remove(), 300);
  }, 2800);
}

/* --------------------------------------------------------------------------
   4. MI LISTA DE INTERÉS (JSON + localStorage)
   -------------------------------------------------------------------------- */
const CLAVE_LISTA = 'divinaSelva:miLista';

const almacen = {
  leer(clave, valorPorDefecto) {
    try {
      const texto = localStorage.getItem(clave);
      return texto ? JSON.parse(texto) : valorPorDefecto; // texto JSON -> datos JS
    } catch (error) {
      return valorPorDefecto;
    }
  },
  guardar(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor)); // datos JS -> texto JSON
    } catch (error) {
      /* Si el navegador bloquea localStorage, la lista funciona solo en memoria */
    }
  },
  borrar(clave) {
    try {
      localStorage.removeItem(clave);
    } catch (error) { /* sin acción */ }
  }
};

// Solo se conservan los id que existen en el catálogo
let miLista = almacen.leer(CLAVE_LISTA, []);
if (!Array.isArray(miLista)) miLista = [];
miLista = miLista.filter((id) => buscarProducto(id));

const estaEnLista = (id) => miLista.includes(id);

function alternarEnLista(id) {
  const producto = buscarProducto(id);
  if (!producto) return;

  if (estaEnLista(id)) {
    miLista = miLista.filter((item) => item !== id);
    mostrarAviso(`${producto.nombreCorto} se quitó de tu lista`, 'fa-regular fa-heart');
  } else {
    miLista.push(id);
    mostrarAviso(`${producto.nombreCorto} se agregó a tu lista`, 'fa-solid fa-heart');
  }

  almacen.guardar(CLAVE_LISTA, miLista);
  actualizarVistasLista(true);
}

function actualizarVistasLista(animar = false) {
  const cantidad = miLista.length;

  // Contador del menú
  $$('[data-contador-lista]').forEach((contador) => {
    contador.textContent = cantidad;
    contador.classList.toggle('vacio', cantidad === 0);
    if (animar) {
      contador.classList.remove('salta');
      void contador.offsetWidth; // reinicia la animación
      contador.classList.add('salta');
    }
  });

  // Botones de corazón (tarjetas y ventana de detalle)
  $$('[data-favorito]').forEach((boton) => {
    const activo = estaEnLista(boton.dataset.favorito);
    const producto = buscarProducto(boton.dataset.favorito);
    boton.classList.toggle('activo', activo);
    boton.setAttribute('aria-pressed', String(activo));

    const etiquetaTexto = $('span', boton);
    const i = $('i', boton);
    const margen = etiquetaTexto ? ' me-2' : '';
    if (i) i.className = (activo ? 'fa-solid fa-heart' : 'fa-regular fa-heart') + margen;

    if (etiquetaTexto) {
      etiquetaTexto.textContent = activo ? 'En mi lista' : 'Agregar a mi lista';
    } else if (producto) {
      boton.setAttribute('aria-label', activo
        ? `Quitar ${producto.nombreCorto} de mi lista`
        : `Agregar ${producto.nombreCorto} a mi lista`);
    }
  });

  renderizarPanelLista();

  // En el catálogo: se actualizan los contadores de los filtros y,
  // si se está viendo "Mi lista", se vuelve a dibujar
  if (estadoCatalogo.activo) {
    if (estadoCatalogo.categoria === 'lista') renderizarCatalogo();
    else renderizarFiltros();
  }
}

function renderizarPanelLista() {
  const contenedor = $('#listaItems');
  const resumen = $('#resumenLista');
  if (!contenedor || !resumen) return;

  contenedor.replaceChildren();

  if (miLista.length === 0) {
    contenedor.append(
      crear('div', { clase: 'lista-vacia' }, [
        icono('fa-regular fa-heart d-block'),
        crear('p', { clase: 'fw-semibold mb-1', texto: 'Tu lista está vacía' }),
        crear('p', { clase: 'small mb-3', texto: 'Toca el corazón de un producto para guardarlo aquí.' }),
        crear('a', { clase: 'btn btn-morado btn-sm', texto: 'Ir al catálogo', atributos: { href: 'galeria' } })
      ])
    );
    resumen.classList.add('d-none');
    return;
  }

  // map: convierte cada id en su objeto producto
  const productos = miLista.map(buscarProducto);

  productos.forEach((producto) => {
    const item = crear('div', { clase: 'item-lista' }, [
      crear('img', { atributos: { src: producto.imagen, alt: '', loading: 'lazy' } }),
      crear('div', {}, [
        crear('h4', { texto: producto.nombre }),
        crear('small', {
          texto: [producto.precio ? formatoPrecio(producto.precio) : 'Precio a consultar', producto.gramaje]
            .filter(Boolean).join(' · ')
        })
      ]),
      crear('button', {
        clase: 'btn-quitar',
        atributos: { type: 'button', 'data-quitar': producto.id, 'aria-label': `Quitar ${producto.nombreCorto}` }
      }, [icono('fa-solid fa-xmark')])
    ]);
    contenedor.append(item);
  });

  // Total aproximado (reduce) y estado de cada ritual de la selva (filter + every)
  const total = productos.reduce((suma, producto) => suma + (producto.precio || 0), 0);
  const sinPrecio = productos.filter((producto) => !producto.precio).length;
  const estado = $('#estadoRitual');
  estado.replaceChildren();

  if (total > 0) {
    estado.append(crear('span', { clase: 'd-block mb-1' }, [
      crear('strong', { texto: `Total aproximado: ${formatoPrecio(total)}` }),
      document.createTextNode(sinPrecio > 0 ? ` (+ ${sinPrecio} a consultar)` : '')
    ]));
  }

  COMBINACIONES.forEach((combinacion) => {
    const ids = combinacion.pasos.map((paso) => paso.producto);
    const enLista = ids.filter(estaEnLista);
    if (enLista.length === 0) return;
    if (enLista.length === ids.length) {
      estado.append(crear('span', { clase: 'd-block' }, [
        icono('fa-solid fa-star text-morado me-1'),
        crear('strong', { texto: `¡Tienes el ${combinacion.nombre} completo!` })
      ]));
    } else {
      const faltan = ids.filter((id) => !estaEnLista(id)).map((id) => buscarProducto(id).nombreCorto.toLowerCase());
      estado.append(crear('span', { clase: 'd-block', texto: `Para completar el ${combinacion.nombre} te falta: ${unirLista(faltan)}.` }));
    }
  });

  // Mensaje listo para enviar
  const lineas = productos.map((producto) => {
    const detalles = [producto.gramaje, producto.precio ? formatoPrecio(producto.precio) : ''].filter(Boolean).join(' · ');
    return `• ${producto.nombre}${detalles ? ` (${detalles})` : ''}`;
  }).join('\n');
  const mensaje = `Hola, Divina Selva Jáshnan. Quisiera recibir información sobre:\n${lineas}\n\n¡Gracias!`;
  $('#listaWhatsapp').href = enlaceWhatsapp(mensaje);
  $('#listaCorreo').href = enlaceCorreo('Consulta de productos · Divina Selva Jáshnan', mensaje);

  resumen.classList.remove('d-none');
}

function iniciarListaInteres() {
  const vaciar = $('#vaciarLista');
  if (vaciar) {
    vaciar.addEventListener('click', () => {
      miLista = [];
      almacen.guardar(CLAVE_LISTA, miLista);
      actualizarVistasLista(true);
      mostrarAviso('Tu lista quedó vacía', 'fa-solid fa-trash-can');
    });
  }
  actualizarVistasLista(false);
}

/* --------------------------------------------------------------------------
   4B. CARRITO DE COMPRAS (localStorage + pedido por WhatsApp)
   --------------------------------------------------------------------------
   El carrito guarda solo { id, cantidad }; el precio se toma siempre del
   arreglo PRODUCTOS, así un precio cambiado en el catálogo se refleja solo.
   -------------------------------------------------------------------------- */
const CLAVE_CARRITO = 'divinaSelva:carrito';
const CLAVE_DATOS_PEDIDO = 'divinaSelva:datosPedido';
const MAX_POR_PRODUCTO = 20;

let carrito = almacen.leer(CLAVE_CARRITO, []);
if (!Array.isArray(carrito)) carrito = [];
carrito = carrito
  .filter((item) => item && buscarProducto(item.id))
  .map((item) => ({ id: item.id, cantidad: Math.min(Math.max(parseInt(item.cantidad, 10) || 1, 1), MAX_POR_PRODUCTO) }));

const guardarCarrito = () => almacen.guardar(CLAVE_CARRITO, carrito);
const unidadesCarrito = () => carrito.reduce((suma, item) => suma + item.cantidad, 0);

function agregarAlCarrito(id, cantidad = 1, avisar = true) {
  const producto = buscarProducto(id);
  if (!producto) return;
  if (producto.agotado) {
    if (avisar) mostrarAviso(`${producto.nombreCorto} está agotado por ahora`, 'fa-solid fa-circle-info');
    return;
  }

  const item = carrito.find((linea) => linea.id === id);
  if (item) {
    item.cantidad = Math.min(item.cantidad + cantidad, MAX_POR_PRODUCTO);
  } else {
    carrito.push({ id, cantidad: Math.min(cantidad, MAX_POR_PRODUCTO) });
  }

  guardarCarrito();
  if (avisar) mostrarAviso(`${producto.nombreCorto} se agregó al carrito`, 'fa-solid fa-bag-shopping');
  actualizarVistasCarrito(true);
}

function cambiarCantidad(id, cambio) {
  const item = carrito.find((linea) => linea.id === id);
  if (!item) return;
  item.cantidad += cambio;
  if (item.cantidad < 1) {
    quitarDelCarrito(id);
    return;
  }
  item.cantidad = Math.min(item.cantidad, MAX_POR_PRODUCTO);
  guardarCarrito();
  actualizarVistasCarrito(false);
}

function quitarDelCarrito(id) {
  const producto = buscarProducto(id);
  carrito = carrito.filter((linea) => linea.id !== id);
  guardarCarrito();
  if (producto) mostrarAviso(`${producto.nombreCorto} se quitó del carrito`, 'fa-solid fa-xmark');
  actualizarVistasCarrito(true);
}

function agregarRitualAlCarrito(idCombinacion) {
  const combinacion = buscarCombinacion(idCombinacion);
  if (!combinacion) return;
  combinacion.pasos.forEach((paso) => agregarAlCarrito(paso.producto, 1, false));
  mostrarAviso(`El ${combinacion.nombre} se agregó al carrito`, 'fa-solid fa-bag-shopping');
}

// Calcula todas las cifras del carrito en un solo lugar
function calcularCarrito() {
  const lineas = carrito.map((item) => {
    const producto = buscarProducto(item.id);
    const precio = producto.precio || 0;
    return { producto, cantidad: item.cantidad, subtotal: precio * item.cantidad };
  });

  const subtotal = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
  const sinPrecio = lineas.filter((linea) => !linea.producto.precio).length;
  return { lineas, subtotal, sinPrecio, total: subtotal };
}

function actualizarVistasCarrito(animar = false) {
  const unidades = unidadesCarrito();

  $$('[data-contador-carrito]').forEach((contador) => {
    contador.textContent = unidades;
    contador.classList.toggle('vacio', unidades === 0);
    if (animar) {
      contador.classList.remove('salta');
      void contador.offsetWidth;
      contador.classList.add('salta');
    }
  });

  renderizarPanelCarrito();
}

function renderizarPanelCarrito() {
  const contenedor = $('#carritoItems');
  const resumen = $('#resumenCarrito');
  if (!contenedor || !resumen) return;

  contenedor.replaceChildren();

  if (carrito.length === 0) {
    contenedor.append(
      crear('div', { clase: 'lista-vacia' }, [
        icono('fa-solid fa-bag-shopping d-block'),
        crear('p', { clase: 'fw-semibold mb-1', texto: 'Tu carrito está vacío' }),
        crear('p', { clase: 'small mb-3', texto: 'Agrega productos desde el catálogo para armar tu pedido.' }),
        crear('a', { clase: 'btn btn-morado btn-sm', texto: 'Ir al catálogo', atributos: { href: 'galeria' } })
      ])
    );
    resumen.classList.add('d-none');
    return;
  }

  const cuentas = calcularCarrito();

  cuentas.lineas.forEach(({ producto, cantidad, subtotal }) => {
    const control = crear('div', { clase: 'cantidad-carrito', atributos: { role: 'group', 'aria-label': `Cantidad de ${producto.nombreCorto}` } }, [
      crear('button', {
        atributos: { type: 'button', 'data-restar': producto.id, 'aria-label': `Quitar una unidad de ${producto.nombreCorto}` }
      }, [icono('fa-solid fa-minus')]),
      crear('span', { texto: String(cantidad), atributos: { 'aria-live': 'polite' } }),
      crear('button', {
        atributos: { type: 'button', 'data-sumar': producto.id, 'aria-label': `Agregar una unidad de ${producto.nombreCorto}`, ...(cantidad >= MAX_POR_PRODUCTO ? { disabled: '' } : {}) }
      }, [icono('fa-solid fa-plus')])
    ]);

    contenedor.append(crear('div', { clase: 'item-lista item-carrito' }, [
      crear('img', { atributos: { src: producto.imagen, alt: '', loading: 'lazy' } }),
      crear('div', { clase: 'flex-grow-1' }, [
        crear('h4', { texto: producto.nombre }),
        producto.agotado ? crear('small', { clase: 'd-block text-danger', texto: 'Agotado: quítalo para enviar el pedido' }) : null,
        crear('small', {
          clase: 'd-block mb-2',
          texto: producto.precio
            ? [formatoPrecio(producto.precio), producto.gramaje].filter(Boolean).join(' · ')
            : 'Precio a consultar'
        }),
        crear('div', { clase: 'd-flex align-items-center justify-content-between gap-2' }, [
          control,
          crear('strong', { clase: 'small', texto: producto.precio ? formatoPrecio(subtotal) : '' })
        ])
      ]),
      crear('button', {
        clase: 'btn-quitar',
        atributos: { type: 'button', 'data-quitar-carrito': producto.id, 'aria-label': `Quitar ${producto.nombreCorto} del carrito` }
      }, [icono('fa-solid fa-xmark')])
    ]));
  });

  // Totales
  const totales = $('#totalesCarrito');
  const fila = (termino, valor, clase = '') => [
    crear('dt', { clase, texto: termino }),
    crear('dd', { clase, texto: valor })
  ];
  totales.replaceChildren();
  totales.append(...fila('Total', formatoPrecio(cuentas.total), 'total'));
  if (cuentas.sinPrecio > 0) {
    totales.append(crear('p', { clase: 'small text-suave mb-0 mt-1', texto: `${cuentas.sinPrecio} producto(s) con precio a consultar no están en el total.` }));
  }
  totales.append(crear('p', { clase: 'small text-suave mb-0 mt-1', texto: 'El costo del envío se acuerda por WhatsApp.' }));

  resumen.classList.remove('d-none');
}

// Código corto para identificar el pedido en el chat, por ejemplo DS-261210-K4F
function codigoPedido() {
  const fecha = new Date();
  const dia = [fecha.getFullYear() % 100, fecha.getMonth() + 1, fecha.getDate()].map((n) => String(n).padStart(2, '0')).join('');
  const letras = Math.random().toString(36).slice(2, 5).toUpperCase().padEnd(3, 'X');
  return `DS-${dia}-${letras}`;
}

function armarMensajePedido(datos) {
  const cuentas = calcularCarrito();
  const lineas = cuentas.lineas.map(({ producto, cantidad, subtotal }) => {
    const detalle = [producto.gramaje, producto.precio ? formatoPrecio(subtotal) : 'precio a consultar'].filter(Boolean).join(' · ');
    return `• ${cantidad} x ${producto.nombre} (${detalle})`;
  });

  const partes = [
    `Hola, Divina Selva Jáshnan. Quiero hacer este pedido (${datos.codigo}):`,
    '',
    ...lineas,
    '',
    `Total: ${formatoPrecio(cuentas.total)}`
  ];
  if (cuentas.sinPrecio > 0) partes.push(`(${cuentas.sinPrecio} producto(s) con precio a consultar)`);
  partes.push('', `Nombre: ${datos.nombre}`, `Teléfono: ${datos.telefono}`, `Ciudad: ${datos.ciudad}`);
  if (datos.direccion) partes.push(`Dirección: ${datos.direccion}`);
  if (datos.notas) partes.push(`Notas: ${datos.notas}`);
  partes.push('', 'Quedo atenta(o) para acordar el pago y el envío. ¡Gracias!');
  return partes.join('\n');
}

function iniciarCarrito() {
  if (!$('#miCarrito')) return;
  $('#miCarrito').addEventListener('show.bs.offcanvas', despertarServidor);

  // Datos del último pedido (para no escribirlos otra vez)
  const guardados = almacen.leer(CLAVE_DATOS_PEDIDO, {});
  const campos = {
    nombre: $('#carritoNombre'),
    telefono: $('#carritoTelefono'),
    ciudad: $('#carritoCiudad'),
    direccion: $('#carritoDireccion'),
    notas: $('#carritoNotas')
  };
  ['nombre', 'telefono', 'ciudad', 'direccion'].forEach((clave) => {
    if (campos[clave] && typeof guardados[clave] === 'string') campos[clave].value = guardados[clave];
  });
  [campos.nombre, campos.telefono, campos.ciudad].forEach((campo) => {
    campo.addEventListener('input', () => campo.classList.remove('is-invalid'));
  });

  // Botones dentro del panel: sumar, restar, quitar
  $('#miCarrito').addEventListener('click', (evento) => {
    const sumar = evento.target.closest('[data-sumar]');
    const restar = evento.target.closest('[data-restar]');
    const quitar = evento.target.closest('[data-quitar-carrito]');
    if (sumar) cambiarCantidad(sumar.dataset.sumar, 1);
    else if (restar) cambiarCantidad(restar.dataset.restar, -1);
    else if (quitar) quitarDelCarrito(quitar.dataset.quitarCarrito);
  });

  $('#formPedido').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const error = $('#errorPedido');
    const datos = {
      nombre: campos.nombre.value.trim(),
      telefono: campos.telefono.value.trim(),
      ciudad: campos.ciudad.value.trim(),
      direccion: campos.direccion.value.trim(),
      notas: campos.notas.value.trim()
    };

    const telefonoValido = /^\+?[0-9 ()-]{7,20}$/.test(datos.telefono);
    const faltan = [];
    campos.nombre.classList.toggle('is-invalid', !datos.nombre);
    campos.telefono.classList.toggle('is-invalid', !telefonoValido);
    campos.ciudad.classList.toggle('is-invalid', !datos.ciudad);
    if (!datos.nombre) faltan.push('tu nombre');
    if (!telefonoValido) faltan.push('un teléfono válido');
    if (!datos.ciudad) faltan.push('tu ciudad');
    if (!$('#carritoDatos').checked) faltan.push('aceptar la política de privacidad');
    if (carrito.length === 0) faltan.push('al menos un producto');
    if (carrito.some((item) => buscarProducto(item.id).agotado)) faltan.push('quitar los productos agotados');

    const mostrarError = (texto) => {
      error.textContent = texto;
      error.classList.remove('d-none');
    };
    if (faltan.length > 0) {
      mostrarError(`Para enviar tu pedido falta: ${unirLista(faltan)}.`);
      return;
    }
    error.classList.add('d-none');
    almacen.guardar(CLAVE_DATOS_PEDIDO, { nombre: datos.nombre, telefono: datos.telefono, ciudad: datos.ciudad, direccion: datos.direccion });

    // Sin servidor configurado: el mensaje se arma aquí mismo
    if (!API_URL) {
      datos.codigo = codigoPedido();
      window.open(enlaceWhatsapp(armarMensajePedido(datos)), '_blank', 'noopener');
      mostrarAviso(`Pedido ${datos.codigo} listo en WhatsApp. ¡Solo falta enviarlo!`, 'fa-brands fa-whatsapp');
      return;
    }

    // La pestaña se abre ya (si se abre después de esperar, el navegador la bloquea)
    const pestana = window.open('', '_blank');
    const boton = evento.submitter || $('#formPedido button[type="submit"]');
    const textoBoton = boton.innerHTML;
    boton.disabled = true;
    boton.textContent = 'Registrando tu pedido...';

    let enlace;
    let codigo;
    try {
      const respuesta = await pedirApi('/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...datos, items: carrito.map(({ id, cantidad }) => ({ id, cantidad })) })
      }, 25);
      enlace = respuesta.enlace || enlaceWhatsapp(respuesta.mensaje);
      codigo = respuesta.codigo;
    } catch (fallo) {
      if (fallo.estado && fallo.estado < 500) {
        // Datos inválidos o un producto sin unidades: se avisa y no se abre WhatsApp
        if (pestana) pestana.close();
        mostrarError(fallo.message);
        actualizarDesdeApi();
        boton.disabled = false;
        boton.innerHTML = textoBoton;
        return;
      }
      // Servidor caído o lento: el pedido igual llega por WhatsApp
      codigo = codigoPedido();
      enlace = enlaceWhatsapp(armarMensajePedido({ ...datos, codigo }));
    }

    boton.disabled = false;
    boton.innerHTML = textoBoton;
    if (pestana) {
      pestana.opener = null;
      pestana.location.href = enlace;
    } else {
      window.location.href = enlace;
    }
    mostrarAviso(`Pedido ${codigo} listo en WhatsApp. ¡Solo falta enviarlo!`, 'fa-brands fa-whatsapp');
  });

  $('#vaciarCarrito').addEventListener('click', () => {
    carrito = [];
    guardarCarrito();
    actualizarVistasCarrito(true);
    mostrarAviso('Tu carrito quedó vacío', 'fa-solid fa-trash-can');
  });

  actualizarVistasCarrito(false);
}

/* --------------------------------------------------------------------------
   5. TARJETAS DE PRODUCTO (createElement)
   -------------------------------------------------------------------------- */
function crearTarjetaProducto(producto, columnas = 'col-md-6 col-lg-4') {
  const imagen = crear('img', {
    atributos: { src: producto.imagen, alt: producto.nombre, loading: 'lazy' }
  });
  // Si la imagen no carga, se muestra el logo
  imagen.addEventListener('error', () => {
    imagen.src = 'img/logo.png';
    imagen.style.objectFit = 'contain';
    imagen.style.padding = '2rem';
  }, { once: true });

  const etiqueta = crear('span', {
    clase: producto.categoria === 'ambiente' ? 'etiqueta verde' : 'etiqueta',
    texto: CATEGORIAS[producto.categoria]
  });

  const botonFavorito = crear('button', {
    clase: 'btn-favorito',
    atributos: { type: 'button', 'data-favorito': producto.id, 'aria-pressed': 'false', 'aria-label': `Agregar ${producto.nombreCorto} a mi lista` }
  }, [icono('fa-regular fa-heart')]);

  const zonaImagen = crear('div', {
    clase: 'producto-imagen',
    atributos: { 'data-ver-producto': producto.id, role: 'presentation', style: 'cursor:pointer' }
  }, [imagen, etiqueta, botonFavorito]);

  // Con precio: se puede agregar al carrito. Sin precio: se consulta.
  const botonPrincipal = producto.agotado
    ? crear('button', { clase: 'btn btn-morado btn-sm', texto: 'Agotado', atributos: { type: 'button', disabled: '' } })
    : producto.precio
    ? crear('button', {
      clase: 'btn btn-morado btn-sm',
      atributos: { type: 'button', 'data-agregar-carrito': producto.id, 'aria-label': `Agregar ${producto.nombreCorto} al carrito` }
    }, [icono('fa-solid fa-bag-shopping me-2'), document.createTextNode('Agregar')])
    : crear('a', {
      clase: 'btn btn-morado btn-sm',
      texto: 'Consultar',
      atributos: { href: `contacto?producto=${producto.id}` }
    });

  const acciones = crear('div', { clase: 'producto-acciones' }, [
    botonPrincipal,
    crear('button', {
      clase: 'btn btn-contorno-morado btn-sm',
      texto: 'Ver detalle',
      atributos: { type: 'button', 'data-ver-producto': producto.id }
    })
  ]);

  const cuerpo = crear('div', { clase: 'producto-cuerpo' }, [
    crear('h3', { texto: producto.nombre }),
    crear('p', { texto: producto.resumen }),
    crearPrecio(producto),
    crearDatosProducto(producto),
    acciones
  ]);

  const tarjeta = crear('article', { clase: 'producto' }, [zonaImagen, cuerpo]);
  return crear('div', { clase: columnas }, [tarjeta]);
}

/* Productos destacados en la página de inicio */
function iniciarDestacados() {
  const contenedor = $('#destacados');
  if (!contenedor) return;

  // Solo los productos marcados como destacados (filter)
  PRODUCTOS.filter((producto) => producto.destacado).forEach((producto) => {
    const columna = crearTarjetaProducto(producto);
    columna.classList.add('revelar');
    contenedor.append(columna);
  });
}

/* --------------------------------------------------------------------------
   6. CATÁLOGO: búsqueda y filtros (filter, eventos input/keydown/click)
   -------------------------------------------------------------------------- */
const estadoCatalogo = {
  activo: false,
  categoria: 'todos',
  texto: ''
};

function coincideConBusqueda(producto, texto) {
  if (texto === '') return true;
  const contenido = normalizar([producto.nombre, producto.resumen, ...producto.ingredientes].join(' '));
  return contenido.includes(normalizar(texto));
}

function coincideConCategoria(producto, categoria) {
  switch (categoria) {
    case 'todos':
      return true;
    case 'lista':
      return estaEnLista(producto.id);
    default:
      return producto.categoria === categoria;
  }
}

function contarPorCategoria(categoria) {
  // reduce: suma 1 por cada producto que pertenece a la categoría
  return PRODUCTOS.reduce((total, producto) => (coincideConCategoria(producto, categoria) ? total + 1 : total), 0);
}

function renderizarFiltros() {
  const contenedor = $('#filtros');
  if (!contenedor) return;
  contenedor.replaceChildren();

  Object.entries(CATEGORIAS).forEach(([clave, nombre]) => {
    const boton = crear('button', {
      clase: clave === estadoCatalogo.categoria ? 'filtro activo' : 'filtro',
      atributos: { type: 'button', 'data-filtro': clave, 'aria-pressed': String(clave === estadoCatalogo.categoria) }
    });
    if (clave === 'lista') boton.append(icono('fa-solid fa-heart me-1'));
    boton.append(document.createTextNode(`${nombre} (${contarPorCategoria(clave)})`));
    contenedor.append(boton);
  });
}

function renderizarCatalogo() {
  const contenedor = $('#catalogo');
  if (!contenedor) return;

  const { categoria, texto } = estadoCatalogo;
  const resultado = PRODUCTOS.filter((producto) =>
    coincideConCategoria(producto, categoria) && coincideConBusqueda(producto, texto)
  );

  contenedor.replaceChildren();
  resultado.forEach((producto) => {
    const columna = crearTarjetaProducto(producto);
    columna.style.animation = 'aparecer .45s ease';
    contenedor.append(columna);
  });

  // Mensajes de resultado
  const info = $('#resultadoBusqueda');
  const vacio = $('#sinResultados');
  const textoVacio = $('#sinResultadosTexto');

  if (resultado.length === 0) {
    info.textContent = '';
    vacio.classList.remove('d-none');
    textoVacio.textContent = categoria === 'lista' && texto === ''
      ? 'Todavía no tienes productos en tu lista. Toca el corazón de un producto para guardarlo.'
      : `No encontramos productos para “${texto || CATEGORIAS[categoria]}”.`;
  } else {
    vacio.classList.add('d-none');
    const palabra = resultado.length === 1 ? 'producto' : 'productos';
    info.textContent = texto
      ? `${resultado.length} ${palabra} para “${texto}”`
      : `Mostrando ${resultado.length} de ${PRODUCTOS.length} productos`;
  }

  renderizarFiltros();
  actualizarBotonesFavorito();
}

// Actualiza solo los corazones (sin volver a dibujar todo)
function actualizarBotonesFavorito() {
  $$('[data-favorito]').forEach((boton) => {
    const activo = estaEnLista(boton.dataset.favorito);
    boton.classList.toggle('activo', activo);
    boton.setAttribute('aria-pressed', String(activo));
    const i = $('i', boton);
    const margen = $('span', boton) ? ' me-2' : '';
    if (i) i.className = (activo ? 'fa-solid fa-heart' : 'fa-regular fa-heart') + margen;
  });
}

function iniciarCatalogo() {
  const contenedor = $('#catalogo');
  if (!contenedor) return;
  estadoCatalogo.activo = true;

  // Preferencia guardada: el último filtro que eligió la persona
  const filtroGuardado = leerPreferencias().filtro;
  if (filtroGuardado && Object.keys(CATEGORIAS).includes(filtroGuardado)) {
    estadoCatalogo.categoria = filtroGuardado;
  }

  const buscador = $('#buscador');

  // Evento input: se dispara cada vez que el usuario escribe o borra
  buscador.addEventListener('input', (evento) => {
    estadoCatalogo.texto = evento.target.value.trim();
    renderizarCatalogo();
  });

  // Evento de teclado: Escape limpia la búsqueda
  buscador.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') {
      buscador.value = '';
      estadoCatalogo.texto = '';
      renderizarCatalogo();
    }
  });

  // Delegación: un solo escuchador para todos los botones de filtro
  $('#filtros').addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-filtro]');
    if (!boton) return;
    estadoCatalogo.categoria = boton.dataset.filtro;
    guardarPreferencia('filtro', estadoCatalogo.categoria); // se recuerda para la próxima visita
    renderizarCatalogo();
  });

  $('#limpiarFiltros').addEventListener('click', () => {
    buscador.value = '';
    estadoCatalogo.texto = '';
    estadoCatalogo.categoria = 'todos';
    renderizarCatalogo();
    buscador.focus();
  });

  renderizarCatalogo();

  // galeria?ver=jabon abre directamente el detalle del producto
  const parametro = new URLSearchParams(window.location.search).get('ver');
  if (parametro && buscarProducto(parametro)) abrirDetalle(parametro);
}

/* --------------------------------------------------------------------------
   7. VENTANA DE DETALLE CON PESTAÑAS
   -------------------------------------------------------------------------- */
const PESTANAS = [
  { id: 'beneficios', nombre: 'Beneficios' },
  { id: 'uso', nombre: 'Modo de uso' },
  { id: 'composicion', nombre: 'Composición' }
];

function contenidoPestana(producto, pestana) {
  const panel = document.createDocumentFragment();

  switch (pestana) {
    case 'beneficios': {
      const lista = crear('ul');
      producto.beneficios.forEach(({ titulo, texto }) => {
        lista.append(crear('li', {}, [crear('strong', { texto: `${titulo}: ` }), document.createTextNode(texto)]));
      });
      panel.append(lista);
      break;
    }
    case 'uso': {
      const lista = crear(producto.usoEnPasos ? 'ol' : 'ul');
      producto.uso.forEach(({ titulo, texto }) => {
        const li = crear('li');
        if (titulo) li.append(crear('strong', { texto: `${titulo}: ` }));
        li.append(document.createTextNode(texto));
        lista.append(li);
      });
      panel.append(lista);
      break;
    }
    case 'composicion': {
      panel.append(
        crear('p', { clase: 'mb-2' }, [crear('strong', { texto: 'Ingredientes: ' }), document.createTextNode(producto.ingredientes.join(', ') + '.')]),
        crear('p', { clase: 'mb-0' }, [crear('strong', { texto: 'Precaución: ' }), document.createTextNode(producto.advertencia)])
      );
      break;
    }
    default:
      break;
  }
  return panel;
}

// "Forma parte del Ritual de Açaí": enlace a la sección de combinaciones
function enlaceRituales(producto) {
  const combinaciones = combinacionesDe(producto.id);
  if (combinaciones.length === 0) return null;
  const parrafo = crear('p', { clase: 'small text-suave mb-3' }, [icono('fa-solid fa-leaf text-verde me-1'), document.createTextNode('Forma parte del ')]);
  combinaciones.forEach((combinacion, indice) => {
    if (indice > 0) parrafo.append(document.createTextNode(indice === combinaciones.length - 1 ? ' y ' : ', '));
    parrafo.append(crear('a', {
      texto: combinacion.nombre,
      atributos: { href: `galeria?ritual=${combinacion.id}#rituales`, 'data-ir-ritual': combinacion.id }
    }));
  });
  return parrafo;
}

function abrirDetalle(id) {
  const producto = buscarProducto(id);
  const ventana = $('#modalProducto');
  const cuerpo = $('#modalCuerpo');
  if (!producto) return;

  // Sin la ventana (o sin Bootstrap) se lleva al catálogo
  if (!ventana || !cuerpo || !hayBootstrap()) {
    window.location.href = `galeria?ver=${id}`;
    return;
  }

  // Pestañas
  const barra = crear('div', { clase: 'pestanas', atributos: { role: 'tablist', 'aria-label': 'Información del producto' } });
  const panel = crear('div', { clase: 'panel-pestana', atributos: { role: 'tabpanel', id: 'panelDetalle', tabindex: '0' } });

  const activarPestana = (pestanaId, darFoco = false) => {
    $$('.pestana', barra).forEach((boton) => {
      const activa = boton.dataset.pestana === pestanaId;
      boton.classList.toggle('activa', activa);
      boton.setAttribute('aria-selected', String(activa));
      boton.tabIndex = activa ? 0 : -1;
      if (activa && darFoco) boton.focus();
    });
    panel.replaceChildren(contenidoPestana(producto, pestanaId));
  };

  PESTANAS.forEach(({ id: pestanaId, nombre }) => {
    barra.append(crear('button', {
      clase: 'pestana',
      texto: nombre,
      atributos: { type: 'button', role: 'tab', 'data-pestana': pestanaId, 'aria-controls': 'panelDetalle' }
    }));
  });

  barra.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.pestana');
    if (boton) activarPestana(boton.dataset.pestana);
  });

  // Flechas del teclado para moverse entre pestañas
  barra.addEventListener('keydown', (evento) => {
    if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') return;
    evento.preventDefault();
    const ids = PESTANAS.map((p) => p.id);
    const actual = ids.indexOf($('.pestana.activa', barra).dataset.pestana);
    const paso = evento.key === 'ArrowRight' ? 1 : -1;
    const siguiente = (actual + paso + ids.length) % ids.length; // operador módulo
    activarPestana(ids[siguiente], true);
  });

  const botonLista = crear('button', {
    clase: 'btn btn-contorno-morado',
    atributos: { type: 'button', 'data-favorito': producto.id, 'aria-pressed': 'false' }
  }, [icono('fa-regular fa-heart me-2'), crear('span', { texto: 'Agregar a mi lista' })]);

  const info = crear('div', { clase: 'detalle-info' }, [
    crear('span', { clase: 'eyebrow', texto: CATEGORIAS[producto.categoria] }),
    crear('h2', { clase: 'mt-2', texto: producto.nombre, atributos: { id: 'modalTitulo' } }),
    crear('p', { clase: 'text-suave', texto: producto.resumen }),
    crearPrecio(producto),
    crearDatosProducto(producto),
    enlaceRituales(producto),
    barra,
    panel,
    crear('div', { clase: 'd-flex flex-wrap gap-2 mt-4' }, [
      producto.agotado
        ? crear('button', { clase: 'btn btn-morado', texto: 'Agotado por ahora', atributos: { type: 'button', disabled: '' } })
        : producto.precio
        ? crear('button', {
          clase: 'btn btn-morado',
          atributos: { type: 'button', 'data-agregar-carrito': producto.id }
        }, [icono('fa-solid fa-bag-shopping me-2'), document.createTextNode('Agregar al carrito')])
        : null,
      botonLista,
      crear('a', {
        clase: producto.precio ? 'btn btn-contorno-morado' : 'btn btn-morado',
        texto: 'Consultar este producto',
        atributos: { href: `contacto?producto=${producto.id}` }
      })
    ])
  ]);

  const fila = crear('div', { clase: 'row g-0' }, [
    crear('div', { clase: 'col-md-5 detalle-imagen' }, [
      crear('img', { atributos: { src: producto.imagen, alt: producto.nombre } })
    ]),
    crear('div', { clase: 'col-md-7' }, [info])
  ]);

  cuerpo.replaceChildren(fila);
  activarPestana('beneficios');
  actualizarVistasLista(false);

  window.bootstrap.Modal.getOrCreateInstance(ventana).show();
}

/* --------------------------------------------------------------------------
   8. DELEGACIÓN DE EVENTOS GLOBAL (el clic "burbujea" hasta document)
   -------------------------------------------------------------------------- */
function iniciarDelegacion() {
  document.addEventListener('click', (evento) => {
    // 1) Corazón: se evalúa primero para que NO abra también el detalle
    const favorito = evento.target.closest('[data-favorito]');
    if (favorito) {
      evento.preventDefault();
      evento.stopPropagation();
      alternarEnLista(favorito.dataset.favorito);
      return;
    }

    // 2) Agregar al carrito (tarjetas, ficha de producto y rituales)
    const agregar = evento.target.closest('[data-agregar-carrito]');
    if (agregar) {
      evento.preventDefault();
      evento.stopPropagation();
      agregarAlCarrito(agregar.dataset.agregarCarrito);
      return;
    }
    const ritual = evento.target.closest('[data-agregar-ritual]');
    if (ritual) {
      agregarRitualAlCarrito(ritual.dataset.agregarRitual);
      return;
    }
    const pasarLista = evento.target.closest('#listaAlCarrito');
    if (pasarLista) {
      miLista.filter((id) => buscarProducto(id).precio && !buscarProducto(id).agotado).forEach((id) => agregarAlCarrito(id, 1, false));
      mostrarAviso('Tu lista se agregó al carrito', 'fa-solid fa-bag-shopping');
      return;
    }

    // 3) Quitar desde el panel "Mi lista"
    const quitar = evento.target.closest('[data-quitar]');
    if (quitar) {
      alternarEnLista(quitar.dataset.quitar);
      return;
    }

    // 4) Ver detalle (botón o imagen de la tarjeta)
    const ver = evento.target.closest('[data-ver-producto]');
    if (ver) abrirDetalle(ver.dataset.verProducto);
  });
}

/* --------------------------------------------------------------------------
   9. NOSOTROS: ingredientes
   --------------------------------------------------------------------------
   Si el servidor responde, se muestran los ingredientes que la administradora
   marcó en el panel. Si no, se arman con reduce a partir de PRODUCTOS.
   -------------------------------------------------------------------------- */
function ingredientesDesdeProductos() {
  // reduce transforma el array de productos en un objeto:
  // { 'Aceite de açaí': ['Ungüento mágico', 'Jabón de açaí'], ... }
  const mapa = PRODUCTOS.reduce((acumulado, producto) => {
    producto.ingredientes.forEach((ingrediente) => {
      if (!acumulado[ingrediente]) acumulado[ingrediente] = [];
      acumulado[ingrediente].push(producto.nombreCorto);
    });
    return acumulado;
  }, {});

  // Se omiten los nombres genéricos y se muestran los 8 ingredientes más usados
  const GENERICOS = ['Aceites vegetales', 'Mantecas vegetales', 'Aceites esenciales', 'Plantas medicinales'];
  return Object.entries(mapa)
    .filter(([ingrediente]) => !GENERICOS.includes(ingrediente))
    .sort((a, b) => b[1].length - a[1].length) // primero los más usados
    .slice(0, 8)
    .map(([nombre, productos]) => ({ nombre, descripcion: '', productos }));
}

function iniciarIngredientes(lista = ingredientesSitio || ingredientesDesdeProductos(), yaVisibles = false) {
  const contenedor = $('#ingredientes');
  if (!contenedor) return;
  contenedor.replaceChildren();
  contenedor.closest('section')?.classList.toggle('d-none', lista.length === 0);

  lista.forEach(({ nombre, descripcion, productos }, indice) => {
    const tarjeta = crear('div', { clase: 'tarjeta h-100 py-4' }, [
      crear('span', { clase: indice % 2 === 0 ? 'icono-grande mb-3' : 'icono-grande verde mb-3' }, [icono('fa-solid fa-leaf')]),
      crear('h3', { clase: 'h5', texto: nombre })
    ]);
    if (descripcion) tarjeta.append(crear('p', { clase: productos.length ? 'small mb-2' : 'small mb-0', texto: descripcion }));
    if (productos.length) tarjeta.append(crear('p', { clase: 'small mb-0', texto: `Presente en: ${unirLista(productos)}` }));
    const columna = crear('div', { clase: yaVisibles ? 'col-6 col-md-4 col-lg-3 revelar visible' : 'col-6 col-md-4 col-lg-3 revelar' }, [tarjeta]);
    contenedor.append(columna);
  });
}

/* --------------------------------------------------------------------------
   9b. TEXTOS EDITABLES DESDE EL PANEL
   --------------------------------------------------------------------------
   Encabezados de cada página, "Quiénes somos", "Lo que más nos preguntan" y
   enlaces de redes. El HTML trae los textos originales: si el servidor no
   responde, eso es lo que se ve.
   -------------------------------------------------------------------------- */
// "Biodiversidad pura del *Putumayo*" -> texto con <em>Putumayo</em>
function nodosMarcados(texto, simbolo, etiqueta) {
  const partes = String(texto).split(simbolo);
  if (partes.length % 2 === 0) return [document.createTextNode(String(texto))];
  return partes.map((parte, indice) => (indice % 2 === 1 ? crear(etiqueta, { texto: parte }) : document.createTextNode(parte)));
}

// Cambia el texto de un elemento sin borrar el ícono que tenga al principio
function ponerTexto(elemento, texto) {
  if (!elemento || typeof texto !== 'string') return;
  const iconoInicial = elemento.firstElementChild?.tagName === 'I' ? elemento.firstElementChild : null;
  elemento.replaceChildren(...(iconoInicial ? [iconoInicial, document.createTextNode(` ${texto}`)] : [document.createTextNode(texto)]));
  elemento.classList.toggle('d-none', texto.trim() === '');
}

function aplicarEncabezado(contenedor, datos) {
  if (!contenedor || !datos) return;
  ponerTexto($('.eyebrow', contenedor), datos.etiqueta);
  const titulo = $('h1, h2', contenedor);
  if (titulo && datos.titulo) titulo.replaceChildren(...nodosMarcados(datos.titulo, '*', 'em'));
  const subtitulo = $('p.lead, p.intro-seccion', contenedor) || $('.container > p', contenedor);
  if (subtitulo && typeof datos.subtitulo === 'string') {
    subtitulo.textContent = datos.subtitulo;
    subtitulo.classList.toggle('d-none', datos.subtitulo.trim() === '');
  }
}

function aplicarQuienesSomos(datos) {
  const tarjeta = $('[data-seccion="quienesSomos"]');
  if (!tarjeta || !datos) return;
  aplicarEncabezado(tarjeta, datos);

  // Descripción: un párrafo por cada bloque separado por una línea en blanco
  $$(':scope > p', tarjeta).forEach((parrafo) => parrafo.remove());
  const valores = $('.valores', tarjeta);
  String(datos.descripcion || '').split(/\n\s*\n/).map((bloque) => bloque.trim()).filter(Boolean).forEach((bloque) => {
    valores.before(crear('p', {}, nodosMarcados(bloque, '**', 'strong')));
  });

  valores.replaceChildren(...(datos.valores || []).map(({ titulo, texto }) => crear('div', { clase: 'valor' }, [
    icono('fa-solid fa-circle-check'),
    crear('div', {}, [crear('strong', { texto: titulo }), document.createTextNode(texto || '')])
  ])));
  valores.classList.toggle('d-none', !datos.valores?.length);

  // Carrusel de fotos
  const carrusel = $('#carruselNosotros');
  const fotos = (datos.fotos || []).filter((foto) => /^(img\/|https:\/\/|http:\/\/localhost)/.test(foto.imagen));
  if (!carrusel || fotos.length === 0) return;
  window.bootstrap?.Carousel.getInstance(carrusel)?.dispose();
  $('.carousel-indicators', carrusel).replaceChildren(...fotos.map((foto, indice) => crear('button', {
    clase: indice === 0 ? 'active' : '',
    atributos: { type: 'button', 'data-bs-target': '#carruselNosotros', 'data-bs-slide-to': String(indice), 'aria-label': `Imagen ${indice + 1}`, ...(indice === 0 ? { 'aria-current': 'true' } : {}) }
  })));
  $('.carousel-inner', carrusel).replaceChildren(...fotos.map((foto, indice) => {
    const leyenda = crear('div', { clase: 'carousel-caption' });
    if (foto.titulo) leyenda.append(crear('h3', { texto: foto.titulo }));
    if (foto.texto) leyenda.append(crear('p', { texto: foto.texto }));
    return crear('div', { clase: indice === 0 ? 'carousel-item active' : 'carousel-item' }, [
      crear('img', { atributos: { src: foto.imagen, alt: foto.alt || foto.titulo || 'Divina Selva Jáshnan', loading: 'lazy' } }),
      foto.titulo || foto.texto ? leyenda : null
    ].filter(Boolean));
  }));
  const variasFotos = fotos.length > 1;
  $$('.carousel-indicators, .carousel-control-prev, .carousel-control-next', carrusel).forEach((elemento) => elemento.classList.toggle('d-none', !variasFotos));
  if (window.bootstrap && variasFotos) window.bootstrap.Carousel.getOrCreateInstance(carrusel);
}

function aplicarPreguntas(datos) {
  const acordeon = $('#faqAcordeon');
  if (!acordeon || !datos?.lista?.length) return;
  aplicarEncabezado($('[data-seccion="preguntas"]'), datos);
  acordeon.replaceChildren(...datos.lista.map(({ pregunta, respuesta }, indice) => {
    const id = `faq${indice + 1}`;
    const abierta = indice === 0;
    return crear('div', { clase: 'accordion-item' }, [
      crear('h3', { clase: 'accordion-header' }, [
        crear('button', {
          clase: abierta ? 'accordion-button' : 'accordion-button collapsed',
          texto: pregunta,
          atributos: { type: 'button', 'data-bs-toggle': 'collapse', 'data-bs-target': `#${id}`, 'aria-expanded': String(abierta), 'aria-controls': id }
        })
      ]),
      crear('div', { clase: abierta ? 'accordion-collapse collapse show' : 'accordion-collapse collapse', atributos: { id, 'data-bs-parent': '#faqAcordeon' } }, [
        crear('div', { clase: 'accordion-body', texto: respuesta })
      ])
    ]);
  }));
}

// Facebook e Instagram: el enlace del panel reemplaza al del HTML; si se borró, se oculta
function aplicarRedes(negocio) {
  if (!negocio) return;
  $$('[data-red]').forEach((enlace) => {
    const valor = negocio[enlace.dataset.red];
    if (valor === undefined) return;
    const valido = /^https:\/\//.test(valor);
    if (valido) enlace.href = valor;
    enlace.closest('li')?.classList.toggle('d-none', !valido);
  });
}

let ingredientesSitio = null; // lista que llega del panel (null = se arma desde PRODUCTOS)
let contenidoAplicado = '';

function aplicarContenido(datos, yaVisibles = false) {
  if (!datos) return;
  aplicarRedes(datos.negocio);
  if (Array.isArray(datos.ingredientes)) ingredientesSitio = datos.ingredientes;
  const contenido = datos.contenido;
  const firma = JSON.stringify(contenido) + JSON.stringify(datos.ingredientes);
  if (!contenido || firma === contenidoAplicado) return;
  contenidoAplicado = firma;

  Object.entries(contenido.encabezados || {}).forEach(([pagina, encabezado]) => {
    aplicarEncabezado($(`[data-encabezado="${pagina}"]`), encabezado);
  });
  aplicarEncabezado($('[data-seccion="seccionIngredientes"]'), contenido.seccionIngredientes);
  aplicarQuienesSomos(contenido.quienesSomos);
  aplicarPreguntas(contenido.preguntas);
  if (ingredientesSitio) iniciarIngredientes(ingredientesSitio, yaVisibles);
}

/* --------------------------------------------------------------------------
   10. RITUALES DE LA SELVA: combinaciones con su paso a paso (catálogo)
   --------------------------------------------------------------------------
   Todo se dibuja a partir del arreglo COMBINACIONES: para sumar una
   combinación nueva no hay que tocar el HTML.
   -------------------------------------------------------------------------- */
let detenerTemporizador = null; // función para apagar el temporizador al cambiar de ritual

function crearEspecificaciones(combinacion) {
  const fila = crear('div', { clase: 'row g-3 mb-4' });
  combinacion.especificaciones.forEach(({ icono: claseIcono, titulo, texto }, indice) => {
    fila.append(crear('div', { clase: 'col-sm-6 col-lg-3' }, [
      crear('div', { clase: 'tarjeta h-100 py-4' }, [
        crear('span', { clase: indice % 2 === 0 ? 'icono-grande mb-3' : 'icono-grande verde mb-3' }, [icono(claseIcono)]),
        crear('h4', { clase: 'h6 fw-bold', texto: titulo }),
        crear('p', { clase: 'small mb-0', texto })
      ])
    ]));
  });
  return fila;
}

function crearBotonesPasos(combinacion) {
  const columnas = combinacion.pasos.length >= 3 ? 'col-md-4' : 'col-md-6';
  const fila = crear('div', { clase: 'row g-4', atributos: { role: 'tablist', 'aria-label': `Pasos del ${combinacion.nombre}` } });

  combinacion.pasos.forEach((paso, indice) => {
    const numero = indice + 1;
    const fondo = indice % 2 === 0 ? 'background:var(--lila-fondo);color:var(--morado)' : 'background:#E2F4F1;color:var(--verde-oscuro)';
    fila.append(crear('div', { clase: columnas }, [
      crear('button', {
        clase: 'paso',
        atributos: { type: 'button', role: 'tab', 'aria-selected': 'false', 'aria-controls': 'detallePaso', 'data-paso': numero }
      }, [
        crear('span', { clase: 'numero', texto: String(numero).padStart(2, '0') }),
        crear('span', {
          clase: 'icono-grande d-inline-flex align-items-center justify-content-center rounded-3 mb-3',
          atributos: { style: `width:48px;height:48px;${fondo}` }
        }, [icono(paso.icono)]),
        crear('small', { texto: `Paso ${numero} · ${paso.fase}` }),
        crear('h3', { texto: paso.titulo }),
        crear('p', { texto: paso.corto })
      ])
    ]));
  });
  return fila;
}

function crearTemporizador(combinacion) {
  const config = combinacion.temporizador;
  const minutos = (segundos) => (segundos % 60 === 0 ? `${segundos / 60} min` : `${segundos} s`);

  const instrucciones = crear('ol', { clase: 'text-suave small ps-3 mb-0' });
  config.instrucciones.forEach((texto) => instrucciones.append(crear('li', { texto })));

  const fases = crear('div', { clase: 'fases' });
  config.fases.forEach((fase, indice) => {
    fases.append(crear('span', { clase: 'fase', texto: `${indice + 1} · ${fase.nombre} (${minutos(fase.segundos)})`, atributos: { 'data-fase': indice } }));
  });

  return crear('div', { clase: 'row align-items-center g-4 g-lg-5 mt-2' }, [
    crear('div', { clase: 'col-lg-6' }, [
      crear('span', { clase: 'eyebrow', texto: 'Herramienta' }),
      crear('h3', { clase: 'titulo-seccion h2' }, [document.createTextNode('Temporizador del '), crear('em', { texto: `paso ${config.paso}` })]),
      crear('p', { clase: 'text-suave', texto: config.texto }),
      instrucciones
    ]),
    crear('div', { clase: 'col-lg-6' }, [
      crear('div', { clase: 'temporizador text-center' }, [
        crear('div', { clase: 'reloj', atributos: { id: 'reloj' } }, [
          crear('div', { clase: 'reloj-texto' }, [
            crear('strong', { texto: '00:00', atributos: { id: 'relojTiempo' } }),
            crear('span', { texto: 'Listo para iniciar', atributos: { id: 'relojFase' } })
          ])
        ]),
        fases,
        crear('div', { clase: 'd-flex justify-content-center gap-2 flex-wrap' }, [
          crear('button', { clase: 'btn btn-morado', atributos: { type: 'button', id: 'btnIniciar' } }, [icono('fa-solid fa-play me-2'), crear('span', { texto: 'Iniciar' })]),
          crear('button', { clase: 'btn btn-contorno-morado', atributos: { type: 'button', id: 'btnReiniciar' } }, [icono('fa-solid fa-rotate-left me-2'), document.createTextNode('Reiniciar')])
        ])
      ])
    ])
  ]);
}

function mostrarRitual(combinacion) {
  const contenedor = $('#ritualActivo');
  if (!contenedor || !combinacion) return;

  if (detenerTemporizador) detenerTemporizador();
  detenerTemporizador = null;

  // Botones del selector (solo se ven cuando hay más de una combinación)
  $$('[data-ritual]').forEach((boton) => {
    const activo = boton.dataset.ritual === combinacion.id;
    boton.classList.toggle('activo', activo);
    boton.setAttribute('aria-pressed', String(activo));
  });

  const idsProductos = combinacion.pasos.map((paso) => paso.producto);

  const botonAgregar = crear('button', { clase: 'btn btn-morado', atributos: { type: 'button', 'data-agregar-ritual': combinacion.id } }, [
    icono('fa-solid fa-bag-shopping me-2'), document.createTextNode('Agregar el ritual al carrito')
  ]);

  const encabezado = crear('div', { clase: 'row align-items-end g-3 mb-4' }, [
    crear('div', { clase: 'col-lg-8' }, [
      crear('span', { clase: 'eyebrow', texto: combinacion.lema }),
      crear('h3', { clase: 'titulo-seccion h2 mb-2', texto: combinacion.nombre }),
      crear('p', { clase: 'text-suave mb-0', texto: combinacion.resumen })
    ]),
    crear('div', { clase: 'col-lg-4 d-flex flex-wrap gap-2 justify-content-lg-end' }, [
      botonAgregar,
      crear('a', { clase: 'btn btn-contorno-morado', texto: 'Consultar', atributos: { href: `contacto?producto=${combinacion.id}` } })
    ])
  ]);

  const detalle = crear('div', { clase: 'detalle-paso', atributos: { id: 'detallePaso', role: 'tabpanel', 'aria-live': 'polite' } });

  contenedor.replaceChildren(
    encabezado,
    crearEspecificaciones(combinacion),
    crearBotonesPasos(combinacion),
    detalle
  );
  if (combinacion.temporizador) contenedor.append(crearTemporizador(combinacion));

  const botones = $$('.paso[data-paso]', contenedor);

  const mostrarPaso = (numero) => {
    const paso = combinacion.pasos[numero - 1];
    const producto = buscarProducto(paso.producto);
    if (!paso || !producto) return;

    botones.forEach((boton) => {
      const activo = Number(boton.dataset.paso) === numero;
      boton.classList.toggle('activo', activo);
      boton.setAttribute('aria-selected', String(activo));
    });

    const consejos = crear(producto.usoEnPasos ? 'ol' : 'ul', { clase: 'small text-suave ps-3' });
    producto.uso.forEach(({ titulo, texto }) => {
      const li = crear('li', { clase: 'mb-1' });
      if (titulo) li.append(crear('strong', { clase: 'text-dark', texto: `${titulo}: ` }));
      li.append(document.createTextNode(texto));
      consejos.append(li);
    });

    const siguiente = numero === combinacion.pasos.length ? 1 : numero + 1;

    const texto = crear('div', { clase: 'col-md-7 texto' }, [
      crear('span', { clase: 'eyebrow', texto: `Paso ${numero} · ${paso.fase}` }),
      crear('h3', { clase: 'mt-2', texto: paso.titulo }),
      crear('p', { clase: 'text-suave', texto: paso.texto }),
      consejos,
      crear('div', { clase: 'd-flex flex-wrap gap-2 mt-3' }, [
        crear('button', { clase: 'btn btn-morado btn-sm', texto: 'Ver producto', atributos: { type: 'button', 'data-ver-producto': producto.id } }),
        crear('button', {
          clase: 'btn btn-contorno-morado btn-sm',
          texto: siguiente === 1 ? 'Volver al paso 1' : `Siguiente: paso ${siguiente}`,
          atributos: { type: 'button', 'data-ir-paso': siguiente }
        })
      ])
    ]);

    const foto = crear('img', { atributos: { src: producto.imagen, alt: producto.nombre } });
    detalle.replaceChildren(crear('div', { clase: 'row g-0' }, [crear('div', { clase: 'col-md-5 foto' }, [foto]), texto]));
    detalle.classList.remove('cambio');
    void detalle.offsetWidth;
    detalle.classList.add('cambio');
  };

  botones.forEach((boton) => {
    boton.addEventListener('click', () => {
      mostrarPaso(Number(boton.dataset.paso));
      // En celulares el detalle queda debajo de las tarjetas: se lleva a la vista
      if (window.innerWidth < 768) detalle.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  detalle.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-ir-paso]');
    if (!boton) return;
    const numero = Number(boton.dataset.irPaso);
    mostrarPaso(numero);
    botones[numero - 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Agrega a "Mi lista" los productos del ritual que aún no están
  botonAgregar.addEventListener('click', () => {
    const faltan = idsProductos.filter((id) => !estaEnLista(id));
    if (faltan.length === 0) {
      mostrarAviso(`El ${combinacion.nombre} ya está completo en tu lista`, 'fa-solid fa-star');
      return;
    }
    miLista.push(...faltan);
    almacen.guardar(CLAVE_LISTA, miLista);
    actualizarVistasLista(true);
    mostrarAviso(`${combinacion.nombre} agregado a tu lista`, 'fa-solid fa-heart');
  });

  mostrarPaso(1);
  if (combinacion.temporizador) detenerTemporizador = iniciarTemporizador(combinacion.temporizador);
}

function iniciarRituales() {
  const seccion = $('#rituales');
  if (!seccion || COMBINACIONES.length === 0) return;

  // Selector de combinaciones (aparece cuando haya dos o más)
  const selector = $('#selectorRituales');
  if (selector && COMBINACIONES.length > 1) {
    COMBINACIONES.forEach((combinacion) => {
      selector.append(crear('button', {
        clase: 'filtro',
        texto: combinacion.nombre,
        atributos: { type: 'button', 'data-ritual': combinacion.id, 'aria-pressed': 'false' }
      }));
    });
    selector.addEventListener('click', (evento) => {
      const boton = evento.target.closest('[data-ritual]');
      if (boton) mostrarRitual(buscarCombinacion(boton.dataset.ritual));
    });
  } else if (selector) {
    selector.remove();
  }

  // galeria?ritual=ritual-acai abre esa combinación
  const pedido = buscarCombinacion(new URLSearchParams(window.location.search).get('ritual'));
  mostrarRitual(pedido || COMBINACIONES[0]);

  // Enlace "Forma parte del ..." dentro de la ficha de producto
  document.addEventListener('click', (evento) => {
    const enlace = evento.target.closest('[data-ir-ritual]');
    if (!enlace) return;
    evento.preventDefault();
    const ventana = $('#modalProducto');
    if (ventana && hayBootstrap()) window.bootstrap.Modal.getOrCreateInstance(ventana).hide();
    mostrarRitual(buscarCombinacion(enlace.dataset.irRitual));
    seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/* --------------------------------------------------------------------------
   11. RITUALES: temporizador de un paso (setInterval)
   Devuelve una función que lo detiene (se usa al cambiar de ritual).
   -------------------------------------------------------------------------- */
function iniciarTemporizador(config) {
  const reloj = $('#reloj');
  if (!reloj) return null;

  const FASES = config.fases;
  const TOTAL = FASES.reduce((suma, fase) => suma + fase.segundos, 0);

  const tiempo = $('#relojTiempo');
  const nombreFase = $('#relojFase');
  const etiquetasFase = $$('[data-fase]');
  const botonIniciar = $('#btnIniciar');
  const botonReiniciar = $('#btnReiniciar');

  let transcurrido = 0;   // segundos
  let intervalo = null;   // id de setInterval
  let terminado = false;

  const formato = (segundos) => {
    const m = String(Math.floor(segundos / 60)).padStart(2, '0');
    const s = String(segundos % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  // Devuelve la fase actual y los segundos que le quedan
  const faseActual = () => {
    let acumulado = 0;
    for (let i = 0; i < FASES.length; i++) {
      acumulado += FASES[i].segundos;
      if (transcurrido < acumulado) return { indice: i, restante: acumulado - transcurrido };
    }
    return { indice: FASES.length, restante: 0 };
  };

  const pintar = () => {
    const { indice, restante } = faseActual();
    reloj.style.setProperty('--progreso', ((transcurrido / TOTAL) * 100).toFixed(2));

    if (terminado) {
      tiempo.textContent = '¡Listo!';
      nombreFase.textContent = config.final;
    } else {
      tiempo.textContent = formato(restante);
      nombreFase.textContent = intervalo || transcurrido > 0 ? FASES[indice].nombre : 'Listo para iniciar';
    }

    etiquetasFase.forEach((etiqueta) => {
      const numero = Number(etiqueta.dataset.fase);
      etiqueta.classList.toggle('hecha', numero < indice);
      etiqueta.classList.toggle('activa', numero === indice && (intervalo !== null || transcurrido > 0));
    });
  };

  const cambiarBoton = (corriendo) => {
    $('i', botonIniciar).className = corriendo ? 'fa-solid fa-pause me-2' : 'fa-solid fa-play me-2';
    $('span', botonIniciar).textContent = corriendo ? 'Pausar' : transcurrido > 0 && !terminado ? 'Continuar' : 'Iniciar';
  };

  const detener = () => {
    clearInterval(intervalo);
    intervalo = null;
    cambiarBoton(false);
  };

  const tic = () => {
    const faseAntes = faseActual().indice;
    transcurrido += 1;
    const faseDespues = faseActual().indice;

    if (transcurrido >= TOTAL) {
      terminado = true;
      detener();
      mostrarAviso(`¡Tiempo cumplido! ${config.final}.`, 'fa-solid fa-droplet');
    } else if (faseDespues !== faseAntes) {
      const fase = FASES[faseDespues];
      mostrarAviso(`Ahora: ${fase.nombre.toLowerCase()} (${formato(fase.segundos)})`, 'fa-regular fa-bell');
    }
    pintar();
  };

  botonIniciar.addEventListener('click', () => {
    if (intervalo) {
      detener();
      pintar();
      return;
    }
    if (terminado) {
      transcurrido = 0;
      terminado = false;
    }
    intervalo = setInterval(tic, 1000);
    cambiarBoton(true);
    pintar();
  });

  botonReiniciar.addEventListener('click', () => {
    detener();
    transcurrido = 0;
    terminado = false;
    cambiarBoton(false);
    pintar();
  });

  pintar();
  return detener;
}

/* --------------------------------------------------------------------------
   12. FORMULARIO DE CONTACTO: validación, contador y borrador (JSON)
   -------------------------------------------------------------------------- */
const CLAVE_BORRADOR = 'divinaSelva:borradorContacto';

function iniciarFormulario() {
  const formulario = $('#formContacto');
  if (!formulario) return;

  const campos = {
    nombre: $('#nombre'),
    correo: $('#correo'),
    producto: $('#producto'),
    mensaje: $('#mensaje')
  };

  // Opciones del select a partir del array de productos (map)
  PRODUCTOS
    .map((producto) => crear('option', {
      texto: producto.gramaje ? `${producto.nombre} (${producto.gramaje})` : producto.nombre,
      atributos: { value: producto.id }
    }))
    .forEach((opcion) => campos.producto.append(opcion));
  COMBINACIONES.forEach((combinacion) => {
    campos.producto.append(crear('option', {
      texto: `${combinacion.nombre} (${combinacion.pasos.length} productos)`,
      atributos: { value: combinacion.id }
    }));
  });

  // Reglas de validación: cada una devuelve '' si es válido o el mensaje de error
  const reglas = {
    nombre: (valor) => {
      if (valor.trim() === '') return 'Escribe tu nombre.';
      if (valor.trim().length < 3) return 'El nombre debe tener al menos 3 letras.';
      if (/\d/.test(valor)) return 'El nombre no debe contener números.';
      return '';
    },
    correo: (valor) => {
      if (valor.trim() === '') return 'Escribe tu correo electrónico.';
      const patron = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      return patron.test(valor.trim()) ? '' : 'Escribe un correo válido, por ejemplo: nombre@gmail.com';
    },
    mensaje: (valor) => {
      if (valor.trim() === '') return 'Cuéntanos tu consulta.';
      if (valor.trim().length < 10) return 'El mensaje debe tener al menos 10 caracteres.';
      return '';
    }
  };

  const tocados = new Set(); // campos que el usuario ya visitó

  const validarCampo = (nombre) => {
    const campo = campos[nombre];
    const error = reglas[nombre](campo.value);
    const caja = $(`#error${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`);
    campo.classList.toggle('is-invalid', error !== '');
    campo.classList.toggle('is-valid', error === '');
    campo.setAttribute('aria-invalid', String(error !== ''));
    if (caja) caja.textContent = error;
    return error === '';
  };

  // Contador de caracteres del mensaje
  const contador = $('#contadorMensaje');
  const maximo = Number(campos.mensaje.getAttribute('maxlength'));
  const actualizarContador = () => {
    const usados = campos.mensaje.value.length;
    contador.textContent = `${usados} / ${maximo}`;
    contador.classList.toggle('limite', usados >= maximo * 0.9);
  };

  // Borrador: se guarda como JSON mientras la persona escribe
  const guardarBorrador = () => {
    const datos = {
      nombre: campos.nombre.value,
      correo: campos.correo.value,
      producto: campos.producto.value,
      mensaje: campos.mensaje.value
    };
    almacen.guardar(CLAVE_BORRADOR, datos);
  };

  const borrador = almacen.leer(CLAVE_BORRADOR, null);
  if (borrador && typeof borrador === 'object') {
    Object.keys(campos).forEach((clave) => {
      if (typeof borrador[clave] === 'string' && borrador[clave] !== '') campos[clave].value = borrador[clave];
    });
  }

  // contacto?producto=jabon selecciona el producto automáticamente
  const productoUrl = new URLSearchParams(window.location.search).get('producto');
  if (productoUrl && $(`option[value="${CSS.escape(productoUrl)}"]`, campos.producto)) {
    campos.producto.value = productoUrl;
  }

  actualizarContador();

  // Eventos de formulario: blur (pierde el foco) e input (cada tecla)
  Object.keys(reglas).forEach((nombre) => {
    campos[nombre].addEventListener('blur', () => {
      tocados.add(nombre);
      validarCampo(nombre);
    });
    campos[nombre].addEventListener('input', () => {
      if (tocados.has(nombre)) validarCampo(nombre);
    });
  });

  formulario.addEventListener('input', () => {
    actualizarContador();
    guardarBorrador();
  });
  campos.producto.addEventListener('change', guardarBorrador);

  // Envío: preventDefault evita que la página se recargue
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const nombres = Object.keys(reglas);
    nombres.forEach((nombre) => tocados.add(nombre));
    const validos = nombres.map(validarCampo);           // [true, false, true]
    const todoBien = validos.every((valido) => valido);

    if (!todoBien) {
      const primero = nombres[validos.indexOf(false)];
      campos[primero].focus();
      mostrarAviso('Revisa los campos marcados en rojo', 'fa-solid fa-triangle-exclamation');
      return;
    }

    // Objeto con la consulta
    const opcion = campos.producto.options[campos.producto.selectedIndex];
    const consulta = {
      nombre: campos.nombre.value.trim(),
      correo: campos.correo.value.trim(),
      producto: opcion.textContent,
      mensaje: campos.mensaje.value.trim()
    };

    const texto = `Hola, Divina Selva Jáshnan. Soy ${consulta.nombre} (${consulta.correo}).\n`
      + `Producto de interés: ${consulta.producto}.\n\n${consulta.mensaje}`;

    $('#nombreEnviado').textContent = consulta.nombre.split(' ')[0];
    $('#enviarWhatsapp').href = enlaceWhatsapp(texto);
    $('#enviarCorreo').href = enlaceCorreo(`Consulta: ${consulta.producto}`, texto);

    const panel = $('#mensajeEnviado');
    panel.classList.remove('d-none');
    panel.focus();

    formulario.reset();
    almacen.borrar(CLAVE_BORRADOR);
    tocados.clear();
    Object.values(campos).forEach((campo) => campo.classList.remove('is-valid', 'is-invalid'));
    actualizarContador();
  });

  // Botón "Limpiar formulario"
  formulario.addEventListener('reset', () => {
    almacen.borrar(CLAVE_BORRADOR);
    tocados.clear();
    // Se espera un instante: el navegador vacía los campos después del evento reset
    setTimeout(() => {
      Object.values(campos).forEach((campo) => {
        campo.classList.remove('is-valid', 'is-invalid');
        campo.removeAttribute('aria-invalid');
      });
      actualizarContador();
    }, 0);
  });
}

/* --------------------------------------------------------------------------
   13. NAVEGACIÓN, BOTÓN SUBIR Y ANIMACIONES
   -------------------------------------------------------------------------- */
function iniciarNavegacion() {
  const barra = $('#barraNav');
  const menu = $('#menuPrincipal');
  if (!barra) return;

  // Marca el enlace de la página actual (por si se agregan páginas nuevas)
  // Las direcciones no llevan .html (divinaselva.com/contacto); la portada es ./
  const sinExtension = (ruta) => {
    const nombre = ruta.split(/[?#]/)[0].split('/').pop().replace(/\.html$/, '');
    return nombre === '' || nombre === '.' || nombre === 'index' ? './' : nombre;
  };
  const paginaActual = sinExtension(window.location.pathname);
  $$('.nav-selva .nav-link').forEach((enlace) => {
    const activo = sinExtension(enlace.getAttribute('href')) === paginaActual;
    enlace.classList.toggle('active', activo);
    if (activo) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  });

  // Sombra al hacer scroll + botón subir
  const botonSubir = $('#btnSubir');
  const alDesplazar = () => {
    const y = window.scrollY;
    barra.classList.toggle('con-sombra', y > 20);
    if (botonSubir) botonSubir.classList.toggle('visible', y > 500);
  };
  window.addEventListener('scroll', alDesplazar, { passive: true });
  alDesplazar();

  if (botonSubir) {
    botonSubir.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  if (!menu || !hayBootstrap()) return;
  const colapso = window.bootstrap.Collapse.getOrCreateInstance(menu, { toggle: false });

  // Cierra el menú del celular al elegir un enlace
  $$('.nav-link', menu).forEach((enlace) => {
    enlace.addEventListener('click', () => {
      if (menu.classList.contains('show')) colapso.hide();
    });
  });

  // Cierra el menú al tocar fuera de él
  document.addEventListener('click', (evento) => {
    if (menu.classList.contains('show') && !barra.contains(evento.target)) colapso.hide();
  });

  // Cierra el menú con la tecla Escape
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && menu.classList.contains('show')) colapso.hide();
  });

  // Si la pantalla pasa a escritorio, el menú desplegado se cierra
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 992 && menu.classList.contains('show')) colapso.hide();
  });
}

function iniciarAnimaciones() {
  const elementos = $$('.revelar');
  if (elementos.length === 0) return;

  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (sinMovimiento || !('IntersectionObserver' in window)) {
    elementos.forEach((elemento) => elemento.classList.add('visible'));
    return;
  }

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add('visible');
        observador.unobserve(entrada.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  elementos.forEach((elemento, indice) => {
    elemento.style.transitionDelay = `${(indice % 3) * 90}ms`; // efecto escalonado
    observador.observe(elemento);
  });
}

function actualizarAnio() {
  const anio = $('#anio');
  if (anio) anio.textContent = new Date().getFullYear();
}

/* --------------------------------------------------------------------------
   14. PREFERENCIAS: modo claro / oscuro (localStorage + JSON)
   -------------------------------------------------------------------------- */
const CLAVE_PREFERENCIAS = 'divinaSelva:preferencias';

// Todas las preferencias viven en un solo objeto: { tema: 'oscuro', filtro: 'piel' }
function leerPreferencias() {
  const preferencias = almacen.leer(CLAVE_PREFERENCIAS, {});
  return preferencias && typeof preferencias === 'object' ? preferencias : {};
}

function guardarPreferencia(clave, valor) {
  const preferencias = { ...leerPreferencias(), [clave]: valor }; // copia + cambio
  almacen.guardar(CLAVE_PREFERENCIAS, preferencias);
}

function aplicarTema(tema) {
  const raiz = document.documentElement;
  const oscuro = tema === 'oscuro';

  if (oscuro) raiz.setAttribute('data-tema', 'oscuro');
  else raiz.removeAttribute('data-tema');
  raiz.setAttribute('data-bs-theme', oscuro ? 'dark' : 'light'); // componentes de Bootstrap

  const boton = $('#btnTema');
  if (boton) {
    boton.setAttribute('aria-pressed', String(oscuro));
    boton.setAttribute('aria-label', oscuro ? 'Activar modo claro' : 'Activar modo oscuro');
    $('i', boton).className = oscuro ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }
}

function iniciarTema() {
  const boton = $('#btnTema');
  let tema = leerPreferencias().tema === 'oscuro' ? 'oscuro' : 'claro';
  aplicarTema(tema);
  if (!boton) return;

  boton.addEventListener('click', () => {
    tema = tema === 'oscuro' ? 'claro' : 'oscuro'; // operador ternario
    aplicarTema(tema);
    guardarPreferencia('tema', tema);
    mostrarAviso(tema === 'oscuro' ? 'Modo oscuro activado' : 'Modo claro activado',
      tema === 'oscuro' ? 'fa-solid fa-moon' : 'fa-solid fa-sun');
  });
}

/* --------------------------------------------------------------------------
   15. API EXTERNA: clima actual de Mocoa con Open-Meteo (fetch + async/await)
   -------------------------------------------------------------------------- */
const API_CLIMA = {
  latitud: 1.15,          // Mocoa, Putumayo
  longitud: -76.6475,
  url() {
    const variables = 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m';
    return `https://api.open-meteo.com/v1/forecast?latitude=${this.latitud}&longitude=${this.longitud}`
      + `&current=${variables}&timezone=America%2FBogota`;
  }
};
const CLAVE_CLIMA = 'divinaSelva:clima';
const MINUTOS_CACHE_CLIMA = 15;

// Códigos de clima de la Organización Meteorológica Mundial (WMO) que usa Open-Meteo
const CODIGOS_CLIMA = [
  { codigos: [0], texto: 'Despejado', icono: 'fa-sun', iconoNoche: 'fa-moon' },
  { codigos: [1], texto: 'Mayormente despejado', icono: 'fa-cloud-sun', iconoNoche: 'fa-cloud-moon' },
  { codigos: [2], texto: 'Parcialmente nublado', icono: 'fa-cloud-sun', iconoNoche: 'fa-cloud-moon' },
  { codigos: [3], texto: 'Nublado', icono: 'fa-cloud' },
  { codigos: [45, 48], texto: 'Niebla', icono: 'fa-smog' },
  { codigos: [51, 53, 55, 56, 57], texto: 'Llovizna', icono: 'fa-cloud-rain' },
  { codigos: [61, 63, 66, 80, 81], texto: 'Lluvia', icono: 'fa-cloud-rain' },
  { codigos: [65, 67, 82], texto: 'Lluvia fuerte', icono: 'fa-cloud-showers-heavy' },
  { codigos: [71, 73, 75, 77, 85, 86], texto: 'Nieve', icono: 'fa-snowflake' },
  { codigos: [95, 96, 99], texto: 'Tormenta eléctrica', icono: 'fa-cloud-bolt' }
];

function describirClima(codigo, esDeDia) {
  const tipo = CODIGOS_CLIMA.find((item) => item.codigos.includes(codigo))
    || { texto: 'Clima variable', icono: 'fa-cloud' };
  const icono = !esDeDia && tipo.iconoNoche ? tipo.iconoNoche : tipo.icono;
  return { texto: tipo.texto, icono };
}

// Pide los datos a la API. Devuelve una promesa (por eso es async).
async function obtenerClima() {
  // 1) Si se consultó hace menos de 15 minutos, se usa la copia guardada
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE_CLIMA));
    if (guardado && Date.now() - guardado.fecha < MINUTOS_CACHE_CLIMA * 60 * 1000) return guardado.datos;
  } catch (error) { /* sin copia: se consulta la API */ }

  // 2) Consulta real a la API, con un límite de 8 segundos
  const control = new AbortController();
  const limite = setTimeout(() => control.abort(), 8000);
  try {
    const respuesta = await fetch(API_CLIMA.url(), { signal: control.signal });
    if (!respuesta.ok) throw new Error(`La API respondió con el código ${respuesta.status}`);
    const datos = await respuesta.json(); // texto JSON -> objeto
    if (!datos.current) throw new Error('La respuesta no trae el clima actual');

    try {
      sessionStorage.setItem(CLAVE_CLIMA, JSON.stringify({ fecha: Date.now(), datos }));
    } catch (error) { /* sin almacenamiento de sesión */ }
    return datos;
  } finally {
    clearTimeout(limite); // se ejecuta siempre, haya error o no
  }
}

function pintarCargandoClima(contenedor) {
  contenedor.replaceChildren(
    crear('div', { clase: 'clima-estado' }, [
      crear('span', { clase: 'spinner-border spinner-border-sm text-morado', atributos: { 'aria-hidden': 'true' } }),
      crear('span', { texto: 'Consultando el clima en Mocoa...' })
    ])
  );
}

function pintarClima(contenedor, datos) {
  const actual = datos.current;
  const { texto, icono: claseIcono } = describirClima(actual.weather_code, actual.is_day === 1);
  const hora = String(actual.time).slice(11, 16); // "2026-12-04T15:30" -> "15:30"

  const dato = (valor, etiqueta) => crear('div', { clase: 'clima-dato' }, [
    crear('strong', { texto: valor }),
    crear('span', { texto: etiqueta })
  ]);

  contenedor.replaceChildren(
    crear('span', { clase: 'eyebrow', texto: 'Mocoa, Putumayo' }),
    crear('div', { clase: 'clima-principal' }, [
      crear('span', { clase: 'clima-icono' }, [icono(`fa-solid ${claseIcono}`)]),
      crear('div', {}, [
        crear('div', { clase: 'clima-temp', texto: `${Math.round(actual.temperature_2m)} °C` }),
        crear('div', { clase: 'clima-desc', texto })
      ])
    ]),
    crear('div', { clase: 'clima-datos' }, [
      dato(`${Math.round(actual.apparent_temperature)} °C`, 'Sensación'),
      dato(`${Math.round(actual.relative_humidity_2m)} %`, 'Humedad'),
      dato(`${Math.round(actual.wind_speed_10m)} km/h`, 'Viento')
    ]),
    crear('p', { clase: 'clima-fuente' }, [
      document.createTextNode(`Actualizado a las ${hora} · Datos: `),
      crear('a', { texto: 'Open-Meteo', atributos: { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener' } })
    ])
  );
}

function pintarErrorClima(contenedor) {
  const boton = crear('button', {
    clase: 'btn btn-contorno-morado btn-sm',
    texto: 'Intentar de nuevo',
    atributos: { type: 'button' }
  });
  boton.addEventListener('click', cargarClima);

  contenedor.replaceChildren(
    crear('div', { clase: 'clima-estado flex-column align-items-start' }, [
      crear('span', {}, [icono('fa-solid fa-cloud me-2'), document.createTextNode('No pudimos consultar el clima en este momento.')]),
      boton
    ])
  );
}

async function cargarClima() {
  const contenedores = $$('[data-clima]');
  if (contenedores.length === 0) return;

  contenedores.forEach(pintarCargandoClima);
  try {
    const datos = await obtenerClima();
    contenedores.forEach((contenedor) => pintarClima(contenedor, datos));
  } catch (error) {
    console.warn('Clima no disponible:', error.message);
    contenedores.forEach(pintarErrorClima);
  }
}

/* --------------------------------------------------------------------------
   16. GALERÍA DE IMÁGENES CON VISOR (clic, teclado y gestos táctiles)
   -------------------------------------------------------------------------- */
// Las dos primeras imágenes son la flor de la marca y el baño ancestral; las demás salen del arreglo PRODUCTOS (spread + map)
const GALERIA = [
  {
    imagen: 'img/fondo.jpg',
    titulo: 'Nuestra flor',
    descripcion: 'La flor de la selva del Putumayo que representa a Divina Selva Jáshnan.'
  },
  {
    imagen: 'img/bano-ancestral.jpg',
    titulo: 'Baño ancestral',
    descripcion: 'Un baño con plantas en las aguas de la selva: el saber de las abuelas que inspira cada producto.'
  },
  ...PRODUCTOS.map((producto) => ({
    imagen: producto.imagen,
    titulo: producto.nombre,
    descripcion: producto.resumen
  }))
];

function iniciarGaleria() {
  const grilla = $('#galeria');
  const visor = $('#visorGaleria');
  if (!grilla || !visor) return;

  const imagen = $('#visorImagen');
  let actual = 0;

  // Miniaturas
  GALERIA.forEach((foto, indice) => {
    grilla.append(crear('button', {
      clase: 'miniatura',
      atributos: { type: 'button', 'data-indice': indice, 'aria-label': `Ver en grande: ${foto.titulo}` }
    }, [
      crear('img', { atributos: { src: foto.imagen, alt: '', loading: 'lazy' } }),
      crear('span', { texto: foto.titulo })
    ]));
  });

  const mostrar = (indice) => {
    actual = (indice + GALERIA.length) % GALERIA.length; // de la última vuelve a la primera
    const foto = GALERIA[actual];
    imagen.src = foto.imagen;
    imagen.alt = foto.titulo;
    $('#visorTitulo').textContent = foto.titulo;
    $('#visorDescripcion').textContent = foto.descripcion;
    $('#visorContador').textContent = `${actual + 1} / ${GALERIA.length}`;
  };

  grilla.addEventListener('click', (evento) => {
    const miniatura = evento.target.closest('.miniatura');
    if (!miniatura) return;
    mostrar(Number(miniatura.dataset.indice));
    if (hayBootstrap()) window.bootstrap.Modal.getOrCreateInstance(visor).show();
    else window.open(GALERIA[actual].imagen, '_blank');
  });

  $('#visorAnterior').addEventListener('click', () => mostrar(actual - 1));
  $('#visorSiguiente').addEventListener('click', () => mostrar(actual + 1));

  // Teclado: flechas izquierda y derecha
  visor.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowLeft') mostrar(actual - 1);
    if (evento.key === 'ArrowRight') mostrar(actual + 1);
  });

  // Celular: deslizar el dedo a la izquierda o a la derecha
  let inicioX = null;
  imagen.addEventListener('touchstart', (evento) => { inicioX = evento.touches[0].clientX; }, { passive: true });
  imagen.addEventListener('touchend', (evento) => {
    if (inicioX === null) return;
    const distancia = evento.changedTouches[0].clientX - inicioX;
    if (Math.abs(distancia) > 40) mostrar(distancia < 0 ? actual + 1 : actual - 1);
    inicioX = null;
  });
}

/* --------------------------------------------------------------------------
   17. INICIO: se ejecuta cuando el HTML terminó de cargar
   -------------------------------------------------------------------------- */
/* --------------------------------------------------------------------------
   DATOS FRESCOS DEL SERVIDOR
   Se piden después de dibujar la página; si cambiaron, se vuelve a dibujar
   lo que depende de ellos.
   -------------------------------------------------------------------------- */
async function actualizarDesdeApi() {
  if (!API_URL) return;
  let datos;
  try {
    datos = await pedirApi('/catalogo', {}, 60);
  } catch (error) {
    return; // sin conexión: se quedan los datos que ya se ven
  }
  despertado = true;
  almacen.guardar(CLAVE_CATALOGO, datos);
  aplicarContenido(datos, true); // textos del panel (encabezados, Quiénes somos, preguntas...)
  const firma = JSON.stringify(datos.productos) + JSON.stringify(datos.combinaciones) + JSON.stringify(datos.categorias);
  if (firma === catalogoAplicado) return;
  aplicarCatalogo(datos);
  refrescarVistas();
}

function refrescarVistas() {
  // Se quitan de la lista y del carrito los productos que ya no existen
  miLista = miLista.filter((id) => buscarProducto(id));
  almacen.guardar(CLAVE_LISTA, miLista);
  carrito = carrito.filter((item) => buscarProducto(item.id));
  guardarCarrito();

  const destacados = $('#destacados');
  if (destacados) {
    destacados.replaceChildren();
    PRODUCTOS.filter((producto) => producto.destacado).forEach((producto) => destacados.append(crearTarjetaProducto(producto)));
  }
  if (estadoCatalogo.activo) {
    if (!CATEGORIAS[estadoCatalogo.categoria]) estadoCatalogo.categoria = 'todos';
    renderizarCatalogo();
  }
  const ritualVisible = $('[data-ritual].activo')?.dataset.ritual || $('[data-agregar-ritual]')?.dataset.agregarRitual;
  if ($('#ritualActivo') && COMBINACIONES.length) mostrarRitual(buscarCombinacion(ritualVisible) || COMBINACIONES[0]);
  actualizarVistasLista(false);
  actualizarVistasCarrito(false);
}

document.addEventListener('DOMContentLoaded', () => {
  iniciarTema();
  iniciarNavegacion();
  iniciarDestacados();
  if (API_URL) aplicarContenido(almacen.leer(CLAVE_CATALOGO, null)); // textos de la visita anterior
  iniciarIngredientes();
  iniciarDelegacion();
  iniciarListaInteres();
  iniciarCarrito();
  iniciarCatalogo();
  iniciarGaleria();
  iniciarRituales();
  iniciarFormulario();
  cargarClima();        // asíncrona: no detiene el resto de la página
  actualizarAnio();
  iniciarAnimaciones(); // al final, para incluir los elementos creados con JS
  actualizarDesdeApi(); // datos frescos del panel de administración (si hay servidor)
});
