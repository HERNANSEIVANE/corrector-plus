// Nombres y apellidos comunes en la Argentina que el diccionario es_AR no trae. Se suman como palabras
// conocidas, solo con mayúscula: así «Ruben» → «Rubén», «Sanchez» → «Sánchez», y «Lucas» o «Gonzalo» no se marcan.
// Ojo: solo formas correctas (con la tilde que llevan, o sin tilde si no llevan).
export const NOMBRES = [
  // Nombres con tilde
  'Hernán', 'Rubén', 'Martín', 'Joaquín', 'Agustín', 'Sebastián', 'Julián', 'Ramón', 'Germán', 'Iván', 'Adrián', 'Damián',
  'Fabián', 'Cristián', 'Simón', 'Andrés', 'Tomás', 'Nicolás', 'Matías', 'Jesús', 'Ángel', 'Óscar', 'Víctor', 'Héctor',
  'Raúl', 'Saúl', 'Darío', 'Efraín', 'Benjamín', 'Valentín', 'Fermín', 'Máximo', 'Elías', 'Tobías', 'Jonás', 'Gastón',
  'Néstor', 'Aníbal', 'Álvaro', 'José', 'Cristóbal', 'Gerónimo', 'Jerónimo', 'Adán', 'Aarón', 'Moisés', 'Isaías',
  'Zacarías', 'Hipólito', 'Teófilo', 'Félix', 'César', 'Lázaro', 'Leónidas', 'Noé', 'Joel', 'Ismael',
  'María', 'Lucía', 'Sofía', 'Inés', 'Belén', 'Mónica', 'Verónica', 'Noemí', 'Débora', 'Bárbara', 'Nélida', 'Mía',
  'Ángela', 'Ángeles', 'Ámbar', 'Rocío', 'Fátima', 'Itatí', 'Anahí', 'Jazmín', 'Asunción', 'Concepción', 'Rosalía',
  'Salomé', 'Úrsula', 'Zoé', 'Eugenia', 'Raquel', 'Aldana',
  // Nombres sin tilde (para que no se marquen)
  'Lucas', 'Mario', 'Gonzalo', 'Ignacio', 'Patricio', 'Ricardo', 'Sergio', 'Octavio', 'Rodrigo', 'Facundo', 'Lautaro',
  'Bautista', 'Thiago', 'Santiago', 'Mateo', 'Juan', 'Pablo', 'Diego', 'Marcelo', 'Gustavo', 'Leandro', 'Mariano',
  'Esteban', 'Emiliano', 'Maximiliano', 'Ezequiel', 'Rafael', 'Nahuel', 'Ulises', 'Alejandro', 'Fernando', 'Federico',
  'Francisco', 'Guillermo', 'Horacio', 'Hugo', 'Javier', 'Jorge', 'Leonardo', 'Luciano', 'Marcos', 'Miguel', 'Omar',
  'Pedro', 'Roberto', 'Rolando', 'Walter', 'Claudio', 'Carlos', 'Daniel', 'Eduardo', 'Enrique', 'Fabio', 'Gabriel',
  'Ana', 'Laura', 'Paula', 'Carolina', 'Florencia', 'Agustina', 'Josefina', 'Martina', 'Julieta', 'Valeria', 'Victoria',
  'Milagros', 'Melisa', 'Micaela', 'Camila', 'Candela', 'Guadalupe', 'Dolores', 'Mercedes', 'Pilar', 'Ximena',
  'Yanina', 'Tamara', 'Ludmila', 'Abril', 'Cecilia', 'Silvia', 'Graciela', 'Marcela', 'Gabriela', 'Daniela', 'Mariana',
  'Romina', 'Soledad', 'Natalia', 'Vanesa', 'Lorena', 'Analía', 'Liliana', 'Noelia', 'Celeste', 'Antonella', 'Brenda',
  // Apellidos con tilde
  'Sánchez', 'González', 'Rodríguez', 'Fernández', 'López', 'Martínez', 'Pérez', 'Gómez', 'Díaz', 'Álvarez', 'Giménez',
  'Jiménez', 'Hernández', 'Domínguez', 'Benítez', 'Suárez', 'Gutiérrez', 'Ramírez', 'Vázquez', 'Chávez', 'Núñez',
  'Muñoz', 'Ibáñez', 'Gálvez', 'Méndez', 'Márquez', 'Velázquez', 'Velásquez', 'Báez', 'Páez', 'Sáez', 'Sáenz', 'Peláez',
  'Narváez', 'Ordóñez', 'Cáceres', 'Ríos', 'García', 'Acuña', 'Agüero', 'Almirón', 'Aráoz', 'Arévalo', 'Ávalos',
  'Ávila', 'Beltrán', 'Bermúdez', 'Calderón', 'Carrión', 'Castañeda', 'Chacón', 'Colón', 'Córdoba', 'Córdova', 'Cortés',
  'Cuéllar', 'Galíndez', 'Garzón', 'Guzmán', 'Juárez', 'León', 'Marín', 'Menéndez', 'Miño', 'Monzón', 'Peña',
  'Rincón', 'Rolón', 'Solís', 'Tévez', 'Valdés', 'Vélez', 'Yáñez', 'Zárate', 'Zúñiga', 'Asís', 'Galán', 'Durán',
  'Morán', 'Millán', 'Echeverría', 'Larrañaga', 'Iñíguez', 'Jáuregui', 'Patiño', 'Roldán', 'Ludueña', 'Martín',
  // Apellidos sin tilde
  'Ruiz', 'Ortiz', 'Alcaraz', 'Mujica', 'Ramos', 'Romero', 'Sosa', 'Aguirre', 'Barrientos', 'Cardozo', 'Godoy', 'Herrera',
  'Ibarra', 'Ledesma', 'Lucero', 'Maldonado', 'Medina', 'Moyano', 'Ojeda', 'Olmos', 'Orellana', 'Pacheco', 'Pereyra',
  'Quiroga', 'Quintana', 'Rosales', 'Salazar', 'Sanabria', 'Sarmiento', 'Serrano', 'Sotelo', 'Toledo', 'Torres',
  'Valdez', 'Villalba', 'Bustamante', 'Galeano', 'Leiva', 'Acosta', 'Molina', 'Morales', 'Castro', 'Rojas',
  'Silva', 'Vera', 'Ferreyra', 'Figueroa', 'Luna', 'Cabrera', 'Ponce', 'Vega', 'Navarro', 'Correa', 'Coronel', 'Escobar',
];

// Abreviaturas de uso común que es_AR no trae («uds», «Sr.», «Lic.»). En minúscula: así valen también con mayúscula.
export const ABREVIATURAS = [
  'ud', 'uds', 'vd', 'vds', 'sr', 'sres', 'sra', 'sras', 'srta', 'dr', 'dres', 'dra', 'dras', 'lic', 'ing', 'arq', 'prof',
  'cdor', 'cdora', 'esc', 'abog', 'etc', 'tel', 'cel', 'nro', 'nros', 'núm', 'pág', 'págs', 'aprox', 'depto', 'dpto',
  'gral', 'av', 'avda', 'admin', 'adm', 'dto', 'cía', 'hs', 'min', 'seg', 'km', 'kg', 'cm', 'mm', 'mts',
];
