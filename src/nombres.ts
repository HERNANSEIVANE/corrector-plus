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
  // Más nombres frecuentes
  'Ailén', 'Aimé', 'Ainhoa', 'Alelí', 'Ángeles', 'Araceli', 'Begoña', 'Dalila', 'Elisa', 'Elsa', 'Emilia', 'Estefanía',
  'Eliana', 'Evangelina', 'Fabiana', 'Fernanda', 'Gisela', 'Giselle', 'Guillermina', 'Hilda', 'Irene', 'Jaquelina',
  'Jesica', 'Jésica', 'Jimena', 'Juliana', 'Leticia', 'Lidia', 'Lourdes', 'Luciana', 'Luján', 'Magalí', 'Malena',
  'Mailén', 'Marisa', 'Maricel', 'Marina', 'Mariela', 'Marta', 'Matilde', 'Miriam', 'Nadia', 'Nahir', 'Nair', 'Nancy',
  'Natalí', 'Nerea', 'Nora', 'Norma', 'Olga', 'Paola', 'Patricia', 'Priscila', 'Rocío', 'Rosana', 'Rosario', 'Sabrina',
  'Sandra', 'Selene', 'Sol', 'Solange', 'Stella', 'Susana', 'Tatiana', 'Teresa', 'Valentina', 'Vanina', 'Viviana',
  'Yamila', 'Yésica', 'Zulema', 'Adriana', 'Alejandra', 'Alicia', 'Andrea', 'Beatriz', 'Carla', 'Claudia', 'Cristina',
  'Delfina', 'Elena', 'Emma', 'Gimena', 'Isabel', 'Isabella', 'Jazmín', 'Juana', 'Karina', 'Lara', 'Lorena', 'Lucila',
  'Mara', 'Margarita', 'Mariángeles', 'Mariel', 'Mirta', 'Olivia', 'Pía', 'Renata', 'Sara', 'Silvana', 'Sonia', 'Trinidad',
  'Agustín', 'Alan', 'Alberto', 'Alfredo', 'Amadeo', 'Ariel', 'Armando', 'Bruno', 'Ciro', 'Dante', 'Diego', 'Elías',
  'Emanuel', 'Emmanuel', 'Ernesto', 'Fausto', 'Felipe', 'Franco', 'Gerardo', 'Gustavo', 'Hugo', 'Ian', 'Isaac', 'Jonathan',
  'Juan', 'Julio', 'Leandro', 'Lisandro', 'Lorenzo', 'Luis', 'Manuel', 'Marcelo', 'Mariano', 'Mauricio', 'Mateo',
  'Nahuel', 'Norberto', 'Osvaldo', 'Pablo', 'Pascual', 'Ramiro', 'Renzo', 'Rubén', 'Santiago', 'Santino', 'Thiago',
  'Tiago', 'Valentino', 'Vicente', 'Thiago', 'Bastián', 'Galván', 'Lisandro', 'Gaspar', 'Ezequías', 'Nehuén', 'Ayelén',
  'Maitén', 'Aylén', 'Ludmila', 'Brisa', 'Morena', 'Catalina', 'Clara', 'Lola', 'Sofía', 'Juliana',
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
  // Más apellidos frecuentes
  'Albornoz', 'Alonso', 'Arce', 'Arias', 'Avellaneda', 'Barrios', 'Benavídez', 'Blanco', 'Bravo', 'Bustos',
  'Campos', 'Carrizo', 'Cejas', 'Chaves', 'Cisneros', 'Contreras', 'Cuello', 'Delgado', 'Duarte', 'Espíndola', 'Farías',
  'Flores', 'Franco', 'Fuentes', 'Funes', 'Gallardo', 'Gauna', 'Gil', 'Guerrero', 'Ríos', 'Lezcano', 'Lobo', 'Lucero',
  'Machado', 'Maidana', 'Mansilla', 'Medina', 'Mercado', 'Miranda', 'Montenegro', 'Montes', 'Montiel', 'Mora', 'Moreno',
  'Nieto', 'Olivera', 'Oviedo', 'Palacios', 'Paz', 'Peralta', 'Quiroz', 'Ramos', 'Reyes', 'Rivero', 'Rivas', 'Robles',
  'Roldán', 'Salas', 'Salinas', 'Santillán', 'Santos', 'Segovia', 'Sena', 'Soria', 'Soto', 'Tapia', 'Vallejos', 'Varela',
  'Vargas', 'Vidal', 'Villarreal', 'Zalazar', 'Zapata', 'Ávila', 'Bazán', 'Céspedes', 'Cristaldo', 'Frías', 'Galarza',
  'Gaitán', 'Insaurralde', 'Jara', 'Lencina', 'Lugones', 'Martín', 'Meza', 'Ocampo', 'Paredes', 'Pereira', 'Ramón',
  'Sequeira', 'Sosa', 'Valdivia', 'Verón', 'Villegas', 'Zabala', 'Zalazar', 'Ojeda', 'Rossi', 'Russo', 'Ferrari',
  'Romano', 'Colombo', 'Bianchi', 'Ricci', 'Greco', 'Bruno', 'Gallo', 'Costa', 'Fontana', 'Moretti', 'Marino', 'Rinaldi',
  'Lombardi', 'Esposito', 'Giordano', 'Mancini', 'Rizzo', 'Lombardo', 'Barbieri', 'Caruso', 'Ferrara', 'Santoro',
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
