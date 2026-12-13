// Vocabulario de uso real en la Argentina que es_AR no trae. Sale de revisar, una por una, las palabras más
// frecuentes del corpus del modelo de contexto que el corrector marcaba, más listas de préstamos, habla
// rioplatense, nombres, apellidos y marcas. Solo formas correctas: lo dudoso quedó afuera.
// GENERADO (ver el commit que lo agregó): para sumar palabras sueltas, usar palabras-ar.ts.

// Nombres propios, lugares y marcas: solo con esta grafía (en minúscula se marcan).
export const PROPIOS = (
  'Aachen Aaiún Aapresid Abal Abanca Abarth Abascal Abba Abbas Abbate Abbott Abby Abdala Abdel Abdul Abdullah Abelardo ' +
  'Aberdeen Abi Abinader Abner Abouk Abram Abrams Abreu Absa Abu Abuja Acab Acapulco Acara Acassuso Accenture Accuweather ' +
  'AccuWeather Acer Acha Achával Acindar Acnur Aconcagua Aconquija Actimel Actis Activia Acton Actron Actur Acumar ' +
  'Adalberto Adam Adams Adar Adara Addams Addie Addison Adecco Adefa Adeje Adelaida Adelaide Adele Adén Adenauer Adidas ' +
  'Adif Adkins Adler Adolf Adolph Adorni Adriano Adrianzén Adrien Adrienne Adrogué Adsense Advíncula Adwords AdWords ' +
  'Aedes Aegypti Aemet Aena Aeroméxico Aesan Afa Affleck Afganistán Afip African Agassi Agatha Agmer Agnes Agostino ' +
  'Agroactiva Agrotécnica Aguascalientes Aguayo Aguerre Aguiar Aguinis Agus Ahab Ahmad Ahmadinejad Ahmed Aica Aicm Aifa ' +
  'Aiken Aileen Aimar Aimee Aimogasta Aine Airbnb Airbus Aircross Airef Airpods AirPods Aisha Aitana Aitor Ajax Akbar ' +
  'Akihito Akira Akita Akron Alabama Alaf Alain Alajuela Alajuelense Alak Alamaula Alana Alaniz Alaska Alaskan Álava ' +
  'Albaca Albacete Albal Albania Albany Albee Alberdi Albert Alberta Alberti Albertina Albiach Albiol Albion Albon ' +
  'Albuquerque Alca Alcaidía Alcañiz Alcides Alcira Alcoa Alcobendas Alcocer Alcón Alcoraz Alcorcón Alcorta Aldaia Aldama ' +
  'Alderete Aldi Aldo Aldosivi Aldrin Ale Alé Alec Aleix Aleksandr Alem Alembert Aleph Alepo Aleppo Aleska Alessandra ' +
  'Alessandrini Alessio Alex Álex Alexa Alexander Alexandra Alexandre Alexandria Alexéi Alfafar Alfano Alfie Alfonsín ' +
  'Alfonzo Alfred Algeciras Algemesí Algeria Alhambra Alhaurín Alí Aliexpress AliExpress Alighieri Alikal Alippi Alison ' +
  'Alito Alix Aljafería Allah Allan Allariz Allegra Allen Allentown Allianz Allison Allister Allyson Almafuerte Almanza ' +
  'Almaraz Almeida Almería Almeyda Almodóvar Almonacid Almonte Almudena Almundo Almussafes Alonzo Alós Alperovich ' +
  'Alphonso Alpine Alps Alsina Alsogaray Altagracia Altair Altamira Alterio Altman Alton Altoona Aluar Aluminé Alund Alva ' +
  'Alvarado Alvear Alves Alvez Alvin Alvise Alvite Alyssa Alzira Amadeus Amaia Amaicha Amal Amalfitani Amancio Amaral ' +
  'Amarok Amaru Amaury Amazon Amazonía Amba Ambani Ambato Amber Ambrosetti Ambrosio Ameghino American Américas Amet Amex ' +
  'Amherst Amira Amish Amlo Amman Ammar Amoled Amore Amorebieta Amorim Amorós Amorrortu Ampa Amsafé Amsterdam Ámsterdam ' +
  'Amtrak Amur Amway Anac Anaheim Anáhuac Anand Anastasio Anatole Anatolia Anaya Anc Ancap Áncash Ancelotti Anchorena ' +
  'Andalgalá Andalucía Anders Andersen Anderson Andi Andoni Andrade André Andreani Andréi Andreotti Andresito Andretti ' +
  'Andreu Andrew Andrews Andrey Android Andrómeda Andueza Andújar Andy Anfac Anfield Angelelli Angeli Angelici Angelino ' +
  'Angelinos Angelique Angie Angkor Angle Anglia Angola Angra Angulo Angus Aniceto Aniston Anita Anitta Ankara Anmat Anna ' +
  'Annabelle Annapurna Anne Annette Annie Ansaldi Ansaloni Anselmi Anselmo Anses Antarctic Antares Antártida Antel ' +
  'Antequera Anthony Anthropic Antígona Antioquia Antofagasta Antoine Antolín Antón Antonelli Antoni Antoniale Antonieta ' +
  'Antony Antula Anubis Anuel Anzoátegui Añatuya Añelo Aparicio Apatzingán Apec Aperol Apiba Apla Apocalypse Apollo Apolo ' +
  'Aponte Apple Appleton Apra April Aprilia Aqsa Aquarius Aquila Arab Aracely Arafat Aragón Aragua Aramayo Arámbula ' +
  'Aramco Arancedo Arancibia Arango Aranguren Aranjuez Arantxa Ararat Arath Araucanía Arauco Aravena Araya Arba Archie ' +
  'Arcor Arctic Ardiles Ardohain Arduino Ardusso Arecibo Areco Aredes Arellano Arendt Arequipa Aresep Arganda Argelia ' +
  'Argenprop Argentine Argentores Argerich Argibay Argo Argüello Arguiñano Argus Ariadne Ariane Arianna Arístides ' +
  'Aristóbulo Aristóteles Ariza Arizona Arjona Arkansas Arlía Arlington Arlt Armand Armani Armella Armendáriz Armengol ' +
  'Armenta Armoa Armour Armstrong Arnau Arnaud Arno Arnold Arnoldo Arnulfo Aron Arousa Arraiján Arrascaeta Arredondo ' +
  'Arriaga Arriola Arsat Arsenio Artaud Artaza Arteaga Artear Arteba Artemio Artemis Arteta Arthur Artie Artigas Artois ' +
  'Artur Aruba Arús Asaja Ascasubi Asencio Asgard Asheville Ashley Ashton Asiain Asimov Aspen Asperger Asprilla Assad ' +
  'Assange Asseff Assmann Astacio Astana Aston Astor Astorga Astoria Astra Astrada Astrazeneca AstraZeneca Astrid ' +
  'Astudillo Asunta Asus Atacama Atahualpa Ataliva Atanasio Atari Atech Atenas Atencio Athena Athens Atilio Atkins ' +
  'Atkinson Atlanta Atlantic Atlántida Atlantis Atleti Atma Atmos Atresmedia Atresplayer Atsa Attal Attias Attila Attiyah ' +
  'Atucha Atuel Aubrey Auburn Auckland Auden Audi Audrey Augsburg August Auguste Augustine Augustus Aurelia Aureliano ' +
  'Aurelio Auschwitz Austen Auster Austerlitz Austin Australian Autoblog Avant Avanti Avelino Avendaño Avengers Aventín ' +
  'Aveo Avery Avianca Avignon Aviñón Avis Aviv Avlo Avogadro Avon Avril Axion Axl Ayacucho Aybar Aymar Aymara Ayotzinapa ' +
  'Ayoze Ayres Ayrton Aysa Aysén Ayudín Ayurveda Ayuso Azcárraga Azcón Azcurra Azerbaijan Azerbaiyán Aznar Azón Azopardo ' +
  'Azov Azurduy Azzurri Azzurro Baal Babasónicos Babylon Babysec Bacall Bacardi Bach Bacha Bachelet Bacileff Badajoz ' +
  'Badalona Badía Badosa Baena Baeva Baeza Bafici Bafta Bagdad Baggio Bagley Bagnaia Bagnis Bahama Bahamas Bahamonde ' +
  'Bahrain Bahréin Baigorria Baikal Bailey Baiona Baird Baires Baix Baixa Baixas Bajaj Bajío Baker Bakersfield Bakú ' +
  'Bakunin Balaguer Balah Balaídos Balanta Balbi Balbín Balcanes Balcarce Baldassi Baldini Baldomero Baldoví Baldwin ' +
  'Balears Balenciaga Baleno Balestrini Balfour Bali Ball Ballard Ballester Balmaceda Balseiro Baltazar Balthazar ' +
  'Baltimore Balvanera Balvin Balzac Bam Bambi Banamex Bandung Banega Banegas Banesco Banff Banfield Bangalore Bangkok ' +
  'Bangladés Bangladesh Bankia Bankinter Banks Banksy Bannon Banorte Banreservas Banxico Bapro Baptist Baptiste Baquero ' +
  'Barack Baradel Baradero Barahona Barak Barañao Barbarossa Barbastro Barber Barberis Barbie Barbosa Barbra Barceló ' +
  'Barceloneta Bárcena Barclays Bardella Bardem Baréin Bareiro Barela Barenghi Barents Bari Bariloche Barinas Barker ' +
  'Barkley Barletta Barlow Barnabas Barnard Barnes Barnett Barney Barnier Barone Barovero Barquisimeto Barr Barrabés ' +
  'Barrachina Barral Barrantes Barreiro Barrett Barrick Barry Barrymore Bart Barth Bartlett Bartolo Bartolomé Barton ' +
  'Baruch Basel Bashar Basil Basile Basilea Baskonia Basque Bass Basso Basteiro Basterra Bastianini Basualdo Bataille ' +
  'Bateman Batistuta Batlle Batman Batres Battión Battle Baudelaire Baudrillard Bauen Bauer Bauhaus Baum Bauman ' +
  'Baumgartner Bausili Bavaria Baviera Baxter Bayaspirina Bayer Bayern Bayesian Baylor Bayona Bayreuth Bcie Bcp Bea Beach ' +
  'Bean Beard Beatrice Beatty Beau Beaufort Beaumont Beauvoir Bebote Beccacece Beccar Beck Beckenbauer Beckett Beckham ' +
  'Becky Beder Bedford Bedolla Beethoven Beetlejuice Begin Bei Beijing Bein Beirut Beit Béjar Bela Belarra Belarús ' +
  'Beldent Belem Belfast Bélgorod Belgrado Belgrano Belice Belinda Belisario Bell Bellavista Belli Bellingham Bellocq ' +
  'Belloso Belmont Belmonte Belo Belorado Belta Beltré Beltrones Benasque Benavente Benavides Bend Bender Bendodo ' +
  'Benedetto Benedict Benedictis Benet Benetton Benetússer Benfica Beni Benidorm Benin Bennett Bennie Benny Benoit Benson ' +
  'Bentham Bentley Benton Benz Benzema Benzi Bera Berazategui Bercy Berdych Berenguer Berenice Beretta Berg Bergara ' +
  'Bergen Berger Bergerot Bergman Bergoglio Bergson Berisso Berkeley Berkshire Berlanga Berlín Berliner Berlocq ' +
  'Berlusconi Berman Bermuda Berna Bernabéu Bernadette Bernal Bernanke Bernardino Bernasconi Berni Bernie Bernini ' +
  'Bernstein Berón Berra Berry Bersuit Bert Bertero Bertha Berti Bertie Bertín Berto Bertoni Bertrand Beruti Beryl Bess ' +
  'Bessone Best Besteiro Bestiaria Betancourt Betania Betelgeuse Bétera Beterbiev Beth Bethany Bethesda Betina Betis Beto ' +
  'Betplay Betsson Bette Bettina Betts Betty Beverly Bevilacqua Beyer Beyoncé Bezos Bharat Bhutto Bialet Bibi Bibiana ' +
  'Bible Bica Bichi Bidegain Biden Bieber Biel Bielorrusia Bielsa Bierce Bignone Bilardo Bilbo Bild Bilderberg Bildu Bill ' +
  'Billie Billiken Billy Binance Bingham Binner Bío Biobío Biolcati Bioy Bird Birkenstock Birmania Birmingham Biro Bisbal ' +
  'Biscayne Bishop Bismarck Bismark Bisogno Bissau BitTorrent Bivol Bizarrap Bizet Bizkaia Bizum Blackberry BlackBerry ' +
  'Blackburn Blackpool Blackrock BlackRock Blackstone Blackwell Blaine Blair Blake Blanc Blancanieves Blanchard Blanche ' +
  'Blanchett Blanes Blaquier Blas Blasco Blatter Blázquez Blinken Bloch Blockbuster Blondel Blondie Bloom Bloomberg ' +
  'Bluesky Blumberg Blvd Boada Bobby Bocca Boccaccio Bocelli Bochini Bodart Boden Boedo Boeing Boero Bofill Bogart Bogotá ' +
  'Bohemian Bohr Boise Boko Bolivia Bollywood Bologna Bolonia Bolshoi Bolsonaro Bolton Boluarte Bombay Bonadío Bonafide ' +
  'Bonafini Bonaparte Bond Bonelli Bonet Bonetto Bonfatti Bonifacio Bonmatí Bonn Bonnie Bonoloto Bonzi Booker Booking ' +
  'Boone Booth Borbón Bordaberry Bordeaux Bordet Borelli Borg Borges Borghello Borgia Boric Boris Borja Born Borrell ' +
  'Borussia Bosch Bosco Bose Bosé Bosio Bossa Bossi Boston Botafogo Botnia Botox Botswana Botta Botticelli Bou Bouchard ' +
  'Boudou Boulder Boulez Boulogne Bourbon Bourdieu Bourg Bourne Bournemouth Bouvier Bouwer Bouzas Bove Bowen Bowers Bowie ' +
  'Bowman Boyacá Boyd Boyer Boyle Bozzo Bracho Brad Bradbury Bradford Bradley Bradshaw Brady Bragg Brahim Brahma Brahms ' +
  'Braian Braillard Brain Brais Bran Branca Branch Brandán Brandeis Brando Brandon Brandsen Brandt Brant Braque ' +
  'Brasileirao Brasilia Bratislava Braulio Bravi Bray Brayan Brazil Brecht Breitenstein Bremen Bremer Brendan Brennan ' +
  'Brenner Brent Brentford Breñas Breogán Brest Bret Brett Brewer Brewster Brexit Brey Brice Briceño Bridgeport ' +
  'Bridgerton Bridges Bridgestone Bridget Brie Briggitte Briggs Brigham Bright Brighton Brigitte Brindisi Brinkmann ' +
  'Briones Brisbane Briseño Bristol Brit Britain Britannia Britannica Britez Brítez British Britney Brito Britos Britt ' +
  'Brittany Britten Brno Broadcom Broadway Brochero Brock Brody Brolin Broncano Bronson Bronx Brooke Brooklyn Brooks Bros ' +
  'Browne Browning Brownsville Brubank Bruce Bruckner Bruegel Bruera Brufau Brugada Brunei Brunelleschi Brunswick Brut ' +
  'Bruyne Bryan Bryant Bryce Brzezinski Buap Bublé Bubok Bucaramanga Bucarest Buchanan Buchenwald Buck Buckingham Buckley ' +
  'Budapest Buddy Budweiser Buenavista Buendía Buffalo Buffett Buffy Buglé Bugliotti Buick Bukele Bukowski Bulacio ' +
  'Bulgaria Bulgheroni Bullock Bullrich Bulnes Bunbury Bundesbank Bundesliga Bundestag Bunge Buñol Buñuel Burbank ' +
  'Burberry Burela Burger Burgess Burke Burkina Burlington Burnett Burns Burr Burroughs Burruchaga Bursa Burt Burton ' +
  'Burundi Burzaco Buscapina Busch Bush Bushi Bushnell Busquets Busse Bussi Busti Bustinduy Butler Buzios Búzios Buzzi ' +
  'Byrd Byrne Byron Bytedance ByteDance Caamaño Caba Cabandié Cabernet Cabify Cablevisión Cabrales Cac Cacace Cachafaz ' +
  'Cachi Cadbury Cade Cadícamo Cadillac Cádiz Caesar Caetano Cafayate Cafesg Cage Cagliari Caicedo Caillava Caine Cairo ' +
  'Caitlin Caixa Caixabank CaixaBank Cajal Cajamarca Calabria Calabró Calamaro Calamuchita Calatayud Calcagno Calchaquí ' +
  'Calchaquíes Calcuta Caleb Calero Calgary Calhoun Cali Calixto Callahan Calleri Callie Calvert Calvin Calviño Camagüey ' +
  'Camaño Camargo Camaro Camau Camavinga Cambaceres Cambiasso Camboya Camden Camel Camelot Camerata Cameron Camerún Camet ' +
  'Cami Camille Camiño Cammesa Campagnoli Campanar Campanella Campari Campbell Campello Campi Campín Campoamor Cámpora ' +
  'Camry Camus Camuzzi Canaán Canadian Canapino Canaro Canberra Cancino Cancún Candace Candia Candice Candy Canel Canet ' +
  'Canfranc Cangas Caniggia Cannes Cannon Canseco Cantabria Canterbury Cantilo Cantú Canva Capablanca Capcom Capdevila ' +
  'Caperucita Capi Capitanich Capitol Capra Capri Capriles Capurro Capusotto Caputo Caraballo Carabanchel Carabayllo ' +
  'Carabobo Caram Carapachay Carapaz Caravaca Caravaggio Carazo Carbajal Carballiño Carbap Carbó Carbonell Carboni ' +
  'Cárcano Carcarañá Cardiff Cardone Carefree Carell Cargill Carhué Cari Caribbean Caricom Cariglino Carignano Cariló ' +
  'Carini Cáritas Carl Carles Carli Carlin Carlotto Carlsen Carlson Carlton Carly Carlyle Carme Carmela Carmelo Carmina ' +
  'Carnegie Carney Carnot Carol Caroline Carolyn Caroya Carpenter Carpio Carplay CarPlay Carr Carrefour Carreira Carreño ' +
  'Carrey Carrie Carrier Carrió Carroll Carson Cartagena Cartago Cartier Carvalho Carver Cary Casablanca Casademont ' +
  'Casals Casamiquela Casán Casancrem Casandra Casanello Casaretto Casbas Cascallares Casella Casemayor Casey Casilda ' +
  'Casimiro Casmu Casper Cassandra Cassano Cassidy Cassie Cassius Castagnino Castel Castelar Castell Castellani Castello ' +
  'Castelló Castellón Castells Castex Castries Castrillón Catalá Catalano Catalonia Catalunya Cataluña Catamarca Catania ' +
  'Catarina Catarroja Catena Caterpillar Cathay Catholic Cathy Catt Catupecu Cauca Cáucaso Cauchy Cauquenes Cauteruccio ' +
  'Cavallero Cavalli Cavani Cavenaghi Cavendish Caviahue Cavill Cayenne Cayetano Cayman Cazal Cazorla Cazzu Cbsé CBSé ' +
  'Ccaa Ccoo Ceamse Ceballos Cebrián Cecco Ceci Cecil Cecilio Cecopi Cecotec Cedeño Cedin Cedric Cedrón Cedu Ceferino ' +
  'Ceibal Ceip Celac Celanova Celaya Celedonio Celina Celine Céline Celis Celman Celsius Celso Celtic Celtics Cem Cenace ' +
  'Cenard Centroamérica Ceoe Cepal Cerati Cerdán Cerdeña Ceres Cereso Cerri Cerúndolo Cervantes Cervera Cessna Cesvi ' +
  'Cetina Cetrogar Ceuta Chabán Chabás Chaca Chacabuco Chacao Chacarita Chacho Chad Chadwick Chagall Chagas Chaín Chajarí ' +
  'Chalco Challenger Chaltén Chamartín Chamberlain Chambers Chamical Champagnat Chan Chancay Chandler Chandon Chandra ' +
  'Chanel Chang Changomás Changsha Channing Chantal Chantilly Chañar Chao Chapadmalal Chapelco Chaplin Chapman ' +
  'Chapultepec Charata Chardonnay Charity Charlene Charleston Charley Charli Charlie Charlotte Charly Charo Chas ' +
  'Chascomús Chase Chatgpt ChatGPT Chattanooga Chavarría Chavo Chaya Chayanne Chazarreta Cheatle Chechenia Checoslovaquia ' +
  'Chedraui Cheeky Cheetos Chela Chelo Chelsea Chema Chemolli Cheney Chengdu Chennai Chenoa Chernobyl Cherokee Cherry ' +
  'Chery Cheryl Chesapeake Cheshire Cheste Chester Chesterton Chetumal Chevalier Chevrolet Chevron Chevy Cheyenne Chía ' +
  'Chiapas Chiba Chicago Chicana Chicco Chicharito Chiche Chichén Chicho Chiclana Chiclayo Chido Chiesa Chilavert Chiloé ' +
  'Chilpancingo Chimbas Chimborazo Chin Chinatown Chinese Chipi Chipre Chiqui Chiquis Chirac Chirico Chirillo Chirino ' +
  'Chirinos Chiriquí Chisholm Chivilcoy Chloe Chocolinas Chocón Choel Choele Choi Cholila Cholo Cholula Chomsky Choneros ' +
  'Chong Chongqing Chontico Chopin Chopra Choquehuanca Chos Chou Chris Christ Christensen Christi Christie Christina ' +
  'Christine Christmas Christophe Christopher Chrome Chromebook Chromecast Chronicles Chrysler Chu Chubut Chuck Chucky ' +
  'Chung Chuquisaca Church Churchill Ciadi Cialis Ciancio Cibao Cic Cicu Cienciano Cienfuegos Cifuentes Cillian Cilsa ' +
  'Cincinnati Cinderella Cindy Cinemark Cinthia Cintia Cinzano Cipolletti Cipriani Cipriano Cirigliano Cirilo Cisjordania ' +
  'Citgo Citi Citibanamex Citibank Citigroup Citroen Citroën Ciutat Clacso Clair Claire Clancy Clapton Clare Clarence ' +
  'Clarice Claridge Clarissa Clark Clarke Clarkson Claromecó Claude Claudine Claus Clausewitz Claver Clavijo Clay ' +
  'Claypole Clayton Clem Clemens Clement Clementine Clements Cleo Cleopatra Cleto Cleveland Clics Cliff Clifford Clight ' +
  'Clínic Clint Clinton Clio Clive Clodomira Clooney Clorinda Closs Clotilde Clovis Clyde Cnea Cnmc Coachella Coag ' +
  'Coahuila Coatzacoalcos Cobain Cobb Cobián Cobo Cobos Coby Cocca Cocha Cochabamba Coclé Cocteau Codazzi Cody Coello ' +
  'Coen Cofece Cofepris Coffey Cofler Cogan Cognac Cohan Cohen Cohn Coke Coki Colalao Colapinto Colau Colazo Colbert ' +
  'Colby Coldplay Coleman Coleridge Colette Coli Colin Collboni Colleen Collia Collier Collin Collins Colo Coloma Colombi ' +
  'Colombia Colombres Colosio Colt Coltrane Columbia Columbine Columbus Comafi Comahue Combs Comelli Comesaña Comfer ' +
  'Commons Commonwealth Companc Comperatore Compromís Compton Comte Comú Comunitat Comuns Conade Conadep Conadi Conadu ' +
  'Conae Conaf Conafor Conan Conassif Concacaf Concello Concellos Concord Coneau Conesa Cong Congress Conicet Conille ' +
  'Conin Coninagro Conmebol Connecticut Conner Connery Connie Connolly Connor Connors Conor Conosur Conrad Conrado Conroy ' +
  'Consell Conselleira Conselleiro Conseller Consellera Consellería Consello Constance Constantine Constitution Contepomi ' +
  'Contursi Conu Conway Cook Cooke Coolidge Cooper Cooperstown Coopeservidores Copacabana Copahue Copal Coparmex Copeland ' +
  'Copenhague Copernicus Copilot Copperfield Coqui Coquimbo Cora Corbera Corbusier Corey Corfo Coria Corina Corinthians ' +
  'Cork Corleone Corman Cormillot Cornelia Cornelio Cornelius Cornell Corning Cornish Coromoto Corp Corpacci Corpoelec ' +
  'Correcaminos Cortázar Corti Cortiñas Cortizo Corts Corvalán Corven Corvette Cory Coscia Cosentino Cosío Cosme Cosmo ' +
  'Cosquín Cossa Cosse Costanzo Costco Costello Costner Coti Cotopaxi Cotton Courtney Courtois Cousteau Couto Cova ' +
  'Covadonga Covelia Coventry Covington Cowell Coyoacán Cozumel Cracovia Craft Craig Crane Crawford Creator Credicoop ' +
  'Creek Crescenti Crest Crick Crimea Cris Crismanich Crisóstomo Cristhian Croacia Croce Crockett Crocs Cromañón Cromwell ' +
  'Cronin Croquants Crosby Cross Crow Crowdstrike CrowdStrike Crowe Crowley Crucis Cruise Crunchyroll Crusoe Cruyff ' +
  'Cruzeiro Crystal Ctera Cthulhu Cuatiá Cuauhtémoc Cuban Cubarsí Cubero Cuchi Cucho Cucurella Cúcuta Cuén Cuernavaca ' +
  'Cueto Cugat Cuil Cuit Cuitláhuac Culiacán Cullen Cullera Cundinamarca Cunningham Cunnington Cunqueiro Cupertino Cupra ' +
  'Cuqui Curazao Curbelo Curie Curiel Curitiba Curt Curuchet Curuzú Cuscatlán Cusco Cusi Custer Cuti Cuyomotor Cyber ' +
  'Cybertruck Cynthia Cyrano Cyril Cyrus D\'Angelo Dabi Dabove Dachau Dade Daguerre Dahlmann Daia Daima Daimler Daireaux ' +
  'Daisy Dajabón Dakar Dakota Dalai Daley Dalí Dall Dallas Dalmacio Dalmau Dálmine Dalton Dámaso Damiani Damien Damocles ' +
  'Damon Dana Dani Daniele Daniella Danielle Daniels Daniil Danilo Danna Danny Danone Danubio Dany Daphne Darby Darcy ' +
  'Darfur Darién Darín Darius Darjeeling Darlene Darling Darrell Darren Darryl Darth Dartmouth Darwin Daryl Dávalos Dave ' +
  'Davidson Davies Dávila Davis Davos Davy Dawkins Dawn Dawson Dax Dayán Dayton Daytona Daza Dazn Deadpool Death Debbie ' +
  'Debby Deborah Debra Debs Debussy December Decker Deere Defederico Degas Degli Deheza Deif Deimos Deir DeKalb Delaney ' +
  'Delano Delaware Delbonis Delcy Deleuze Delfino Delhi Delibes Delicious Dell Della Dello Deloitte Delon Delphi Delpo ' +
  'Demarchi Demetrio Demi Demichelis Democratic Demotores Dempsey Dena Deng Denia Dénia Denis Denisse Dennis Denny Denver ' +
  'Denzel Depardieu Depetri Depetris Dépor Depot Depp Derbez Derby Derek Dermaglós Derqui Derrick Derrida Derteano ' +
  'Desantis DeSantis Deschamps Desiree Desmond Despouy Despres Detroit Deuteronomio Deutsche Deux Devi Devin Devon Dewey ' +
  'Dexter Dhabi Diane Dianet Dianne Diarco Dib Dibu DiCaprio Dick Dickens Dickinson Dickson Diddy Diderot Didi Didier ' +
  'Dido Diem Dietrich Digi Dijon Dillon Dilma Dimitri Dinamarca Dindart Dion Dior Diosdado Diputació Dirac Directv ' +
  'DirecTV Dirk Discépolo Discord Disney Disneyland Divine Divisadero Dixie Dixon Django Djokovic Dmitri Dmitry Dodge ' +
  'Dogg Doha Doherty Dolby Dolca Dolce Dolina Dolly Domenech Dominic Dominican Dominick Dominik Dominion Dominique ' +
  'Donahue Donald Donaldo Donaldson Donato Doncic Donda Donetsk Donizetti Donna Donne Donnell Donner Donnie Donny ' +
  'Donostia Donovan Doppler Dorian Doris Dorival Dorothy Dorrego Dorsey Dortmund Dothan Doug Douglas Douglass Dove Dover ' +
  'Downey Downs Doyle Draco Drácula Draghi Drake Dreamliner Dreamworks DreamWorks Drean Dresde Dresden Drew Drexler ' +
  'Dreyfus Dri Dropbox Drupal Dua Dubai Dubái Dublín Dubrovnik Ducati Duchamp Ducó Dudignac Dudley Duero Duffy Duggan ' +
  'Duke Duki Dulles Dumbledore Dumbo Dumont Dunbar Duncan Dundee Dunn Dunne Duomo Dupuy Durango Durant Durañona Durazo ' +
  'Durban Durham Durkheim Durov Dusseldorf Düsseldorf Dustin Dutch Duval Duvalier Duvall Dwayne Dwight Dybala Dyer Dyson ' +
  'Earhart Earl Earle East Easter Eastern Eastman Eastwood Eaton Eau eBay Ebay Eber Ebert Ebitda Ebrahim Ebrard Ebro ' +
  'Ecarri Ecatepec Ecclesia Echagüe Echarri Echavarría Echevarría Echeverri Echeveste Edam Edda Eddie Eddy Edelap Edenor ' +
  'Edesur Edgar Édgar Edimburgo Edinburgh Edinson Edipo Edison Edmond Edmonton Edmund Edna Edomex Edson Edu Eduard ' +
  'Edusuerte Edward Edwards Edwin Eeuu Effie Efrén Efron Egidio Egipto Eibar Eichmann Eiffel Eileen Eilish Eindhoven ' +
  'Einstein Eisenhower Eisenstein Eisner Ejea Eladio Elaine Elam Elbio Elcano Elda Eldorado Elea Eleanor Eleazar Electra ' +
  'Electrolux Elektra Eleonora Elgar Elia Elía Elián Elijah Elina Elio Eliot Elisabeth Elise Eliza Elizondo Ellen Ellie ' +
  'Ellington Elliot Elliott Ellis Ellison Elma Elmer Elmo Elo Elohim Eloísa Eloise Elon Elonce Elpidio Elplural Elton ' +
  'elTrece Eltrece Elul Elva Elvia Elvin Elvio Elvis Elysium Ema Emagister Embraer Emea Emelec Emerson Emery Emil Emily ' +
  'Eminem Emmy Emory Empoli Enargas Enarsa Endemol Endesa Endrick Eneko Enel Engel Engels England English Enlil Ennis ' +
  'Enos Enre Enric Enrico Enríquez Enron Entel Enterprise Epec Epoc Epson Epstein Epuyén Erasmo Erasmus Ercolini Erdogan ' +
  'Eric Erich Erick Ericka Erickson Erico Ericsson Erie Erik Erika Erin Eris Erling Ernest Ernie Ernst Errejón Errol ' +
  'Ersep Erte Ertzaintza Erviti Erwin Escárcega Escassi Escazú Escher Escherichia Escobedo Escrivá Esequibo Eset Eskenazi ' +
  'Eslovaquia Eslovenia Esma Espaillat Espanyol Espert Espínola Espósito Esquadra Esquel Esquerra Esquire Esquiú esRadio ' +
  'Esradio Essalud Essen Essex Esso Estambul Estanislao Estefan Estelí Estella Estelle Esteve Estocolmo Estoril ' +
  'Estrasburgo Etag Etchevehere Eternauta Ethan Ethel Ethereum Ethiopian Etienne Etihad Etios Etna Eton Etruria Eua ' +
  'Euclid Eugene Euler Eunice Eurasia Eurocámara Eurocopa Euroliga Euronews Europe European Europol Eurosport Eurostat ' +
  'Eurovisión Euskadi Evaluna Evan Evangelion Evans Evenepoel Everest Everett Everglades Everton Evian Evo Evola Ewan ' +
  'Ewing Excel Exequiel Exocet Exodus Expoagro Extremadura Exxon Eyre Ezeiza Ezra Fabbiani Fabi Fabra Fábrega Fabricio ' +
  'Fabrizio Fabro Facebook Facua Fadea Fadel Fadu Fadul Fahrenheit Fairbanks Fairfield Faisal Faith Falabella Falaschi ' +
  'Falcao Falcioni Falcó Falcón Falkland Falklands Fallon Falstaff Falú Falucho Famatina Fangio Fanny Fanta Fantino ' +
  'Faraday Farah Farfán Fargo Fariña Farley Farmacity Farmer Farré Farrell Farrelly Farro Farrow Fassi Fatah Father ' +
  'Faulkner Faure Faustina Faustino Favaloro Favio Fayad Faye Fayt February Fede Fedea Fedecámaras Federer FedEx Feid ' +
  'Feige Feijoo Feijóo Fein Feinmann Feira Feldman Feletti Felice Felicia Feliciano Felippe Felisa Fellay Fellini Fellner ' +
  'Fema Femsa Feng Fera Ferdinand Ferguson Fermat Fermi Fernán Fernandes Ferragni Ferraresi Ferraz Ferreiro Ferrell ' +
  'Ferrer Ferreras Ferris Ferrol Ferrovial Feyenoord Feynman Ffaa Fiambalá Fiat Fiba Fibertel Fibonacci Fichte Fidalgo ' +
  'Fide Fidel Fields Fiesa Fifa Figueredo Figueres Fiji Filippini Filippo Filis Fillol Filmus Fils Finch Finlandia Finlay ' +
  'Finn Finul Fiona Fiorella Fiorentina Fiorentino Fiorino Fiorito Fira Firefox Firmat Firpo Fisac Fisher Fisk Fitch Fito ' +
  'Fitur Fitz Fitzgerald Fitzpatrick Flacso Flamengo Flanagan Flanders Flandria Flaubert Flavio Fleischer Fleitas Fleming ' +
  'Fletcher Flickr Flint Florence Florentín Florez Flórez Florian Florianópolis Flowers Floyd Fluence Flybondi Flynn ' +
  'Foden Fokker Foley Fonavi Fonid Fonsi Fontanarrosa Fonzi Forbes Ford Foreman Forest Forester Forlán Forlano Formentera ' +
  'Formerio Formosa Forrest Forster Fortea Fortnite Fortunato Fossati Fosse Foster Fotocasa Foucault Fourier Fourth ' +
  'Fowler Foxx Foz Frade Fran France Francella Francesc Francesco Francescoli Fráncfort Francina Francine Francis Franck ' +
  'Francois Frank Frankel Frankenstein Frankfurt Frankie Franklin Franz Fraser Frau Frávega Frazier Fred Freda Freddie ' +
  'Freddo Freddy Frederic Frederick Fredes Fredy Freeman Freetown Freire French Frepaso Freud Frey Freya Freyre Friburgo ' +
  'Frida Friday Frieda Friedrich Friend Fritz Frodo Froilán Fromm Frondizi Frost Fuba Fuchs Fuengirola Fuenlabrada ' +
  'Fuentealba Fuerteventura Führer Fuji Fujian Fujimori Fujitsu Fujiwara Fukuoka Fukushima Fukuyama Fulbright Fulgencio ' +
  'Fulham Fuller Fullerton Fulton Fundació Furman Furtado Fuster Fuyi Gabbarini Gabi Gabino Gable Gabo Gabriele Gabrielle ' +
  'Gaby Gadafi Gaddafi Gador Gaetz Gafi Gagarin Gage Gaia Gail Gaiman Gainza Galahad Galatasaray Galaxy Galbraith ' +
  'Galdeano Gale Galego Galicia Galifianakis Gall Gallardón Gallup Galmarini Galoto Galtieri Galuccio Galveston Gambia ' +
  'Gamble Gamboa Gamera Gamero Gámez Gamper Gan Gancia Gandalf Gándara Gandhi Gandia Gandía Gandín Gandini Gandman ' +
  'Gandolfo Ganesha Ganges Gantz Gaona Garamendi Garate Garbarino Garcés Garcilaso Garcilazo Gardel Gardner Gareca Gareth ' +
  'Garetto Garfield Garfunkel Garibaldi Garibay Garín Garland Garmin Garnacho Garner Garnero Garnier Garrahan Garramuño ' +
  'Garré Garrett Garriga Garrigós Garrison Garro Garrone Garros Garry Garth Garupá Garvey Gary Gasalla Gasol Gasparini ' +
  'Gasquet Gasset Gates Gatling Gatorade Gatsby Gattás Gaudí Gaudio Gauff Gaulle Gaumont Gautier Gavi Gavin Gavino ' +
  'Gaviria Gaytán Gazprom Gbps Gdansk Gea Geba Geforce GeForce Geller Gelman Gemini Gemma Gena Gene Generalitat Genet ' +
  'Genevieve Genil Geniol Gennaro Genoa Genoveva Geoff Geoffrey George Georgetown Georgette Georgia Georgieva Georgina ' +
  'Gerais Gerald Geraldine Gerard Gerber Gerchunoff Gere Gerez Gerhard Gerli Germain Germani Germany Gerry Gershwin ' +
  'Gerwig Gesell Gestapo Getafe Getty Ghana Ghz Giacometti Giacomo Giallombardo Giammattei Gian Giancarlo Gianco Gianella ' +
  'Gianinna Gianluca Gianni Giannini Giardino Gibbs Gibraltar Gibson Gide Gideon Gieco Gigena Gigi Gigliotti Gijón ' +
  'Gilbert Gilda Gildo Gilead Gilera Gilgamesh Gill Gillespie Gillette Gilliam Gillian Gilligan Gilmore Gilroy Gimeno ' +
  'Gina Ginastera Ginés Ginga Ginger Gini Gino Ginóbili Ginsberg Gio Gioda Gioja Giorgi Giorgia Giorgio Giotto Giovanna ' +
  'Giovanni Gipuzkoa Giráldez Giraldo Girardot Girolami Girón Girona Girotti Gisele GitHub Giudici Giulia Giuliana ' +
  'Giuliano Giulio Giunta Giuseppe Giustiniani Giustozzi Giza Gladstone Glas Glaser Glasgow Glass Glastonbury Glaxo Glen ' +
  'Glenda Glendale Glenn Globalia Glover Glovo Gmail Gobi Godard Goddard Godot Godzilla Goebbels Goering Goethe Gofundme ' +
  'GoFundMe Gogh Gogol Gohan Goiania Goity Goku Golán Golda Golden Golding Goldman Goldsmith Goldwyn Golía Goliath ' +
  'Góngora Gonnet Gonza Gonzales Goñi Good Goodall Goodman Goodwin Goodyear Google Gopro GoPro Gorbachov Gordon Gore ' +
  'Gorman Gorriti Gortari Gotham Gothic Gould Gounod Goya Goye Goyena Goyo Grabois Grace Graceland Gracián Gracie Grady ' +
  'Graham Graiver Gramajo Grameen Grammy Gramsci Granata Granma Granollers Grant Graña Grass Grassi Grau Gray Grayson ' +
  'Grecia Greene Greenpeace Greenspan Greenwich Greer Greg Gregg Gregores Gregory Grenoble Greta Gretchen Gretel Grey ' +
  'Grido Grieg Griesa Griezmann Griffin Griffith Grifols Grimaldi Grimes Grimm Grinch Grindetti Grinnell Grisales ' +
  'Griselda Grisino Griso Groenlandia Grondona Gross Grossi Grosso Grover Grozny Grullón Grumman Gruyere Guacone ' +
  'Guadalajara Guadalquivir Guadarrama Guadiana Guaidó Gualeguay Gualeguaychú Guam Guaminí Guanacaste Guanacasteca ' +
  'Guanajuato Guangdong Guangzhou Guanipa Guantánamo Guardiola Guarnieri Guastavino Guatemala Guayama Guayana Guayaquil ' +
  'Guaymallén Guazú Gucci Güemes Guernica Guerrieri Guggenheim Guillaume Guillem Guillén Guillón Guimaraes Guinness ' +
  'Guiñazú Guipúzcoa Güiraldes Guiteras Gülen Güler Gulliver Gündogan Gunn Gunther Gupta Gustav Gustave Gutenberg ' +
  'Guterres Guthrie Guyana Gvir Gwen Gwyn Gwyneth Gyllenhaal Gypsy Haaland Haaretz Haarp Haas Habermas Hacoaj Hadad Hades ' +
  'Hadid Haedo Hagari Hague Hahn Hai Haifa Haig Hailey Haina Hainan Haití Haley Halifax Halley Hallie Hallmark Halloween ' +
  'Halsey Hama Hamad Hamas Hamás Hamburg Hamburgo Hamilton Hamlet Hammett Hammond Hammurabi Hampshire Hampton Hancock ' +
  'Handy Haney Hangzhou Haniyeh Hank Hanna Hannah Hannibal Hanoi Hans Hansel Hansen Hansi Hanson Harald Haram Harare ' +
  'Harari Hardin Harding Hardy Harfuch Hargreaves Hari Hariri Harlan Harlem Harlequin Harley Haro Harold Haroldo Harper ' +
  'Harrell Harriet Harrington Harris Harrisburg Harrison Harrods Harry Hart Hartford Hartman Harvard Harvey Hasan Hasán ' +
  'Hasbro Hasenkamp Hashem Hasina Hassan Hastings Hathaway Hauche Havaianas Havana Havanna Havel Hawái Hawaii Hawking ' +
  'Hawkins Hawks Hawthorne Haydée Hayden Haydn Hayek Hayes Haynes Hays Hayward Hayworth Hazel Head Hearst Heath Heather ' +
  'Hebe Hebert Hefner Hegel Hegseth Heidegger Heidelberg Heidi Heimlich Heine Heineken Heinrich Heinz Heisenberg Heit ' +
  'Helen Helene Helga Helicobacter Heliodoro Hellas Heller Hellmanns Helmut Helsinki Hemingway Hemsworth Henderson ' +
  'Hendrix Henkel Henley Hennessy Henri Henrik Henrique Henríquez Henry Henson Hepatalgina Hepburn Hera Heras Herbalife ' +
  'Herbert Herder Herediano Hereford Hereu Heriberto Herman Hermann Hermengo Hermes Hermida Herminia Herminio Hermitage ' +
  'Hernandarias Hernando Herr Herschel Hershey Hertz Herzegovina Herzl Herzog Hess Hesse Hewitt Hewlett Hezbolá Hezbollah ' +
  'Hialeah Hiba Hicks Hieronymus Higgins Higgs Highlands Highton Higienol Higuaín Hijitus Hilal Hilary Hilbert Hilfiger ' +
  'Hill Hillary Hillel Hilton Hilux Himalaya Himalayas Himmler Hindi Hinton Hiram Hiroshima Hirsch Hirtz Hirving Hisense ' +
  'Hispanic Hispanoamérica Hitachi Hitchcock Hitler Hizbulá Hizmet Hobart Hobbes Hobbs Hochul Hodge Hodges Hodgkin Hoff ' +
  'Hoffman Hofstadter Hogan Hogwarts Hokkaido Holden Holder Holguín Holiday Holland Hollande Hollander Holley Hollis ' +
  'Holloway Holly Hollywood Holmes Holst Holstein Holt Homan Homer Homero Homs Hong Honolulu Honorio Honshu Hood Hooft ' +
  'Hooker Hooper Hoover Hope Hopi Hopkins Hopper Horace Horford Horn Horne Horowitz Horta Horton Horus Hospitalet Host ' +
  'Hotmail Houdini Hourcade House Houssay Houston Howard Howe Howell Hoyts Hua Huachipato Huacho Huallaga Huamán Huancayo ' +
  'Huang Huanguelén Huánuco Huapi Huáscar Huawei Huayra Hubbard Hubble Huber Hubert Hudson Huelva Huergo Huerva Huesca ' +
  'Huff Huggies Hugh Hughes Huidobro Huincul Hulkenberg Hull Hulu Humahuaca Humanae Humberto Humboldt Hummer Humphrey ' +
  'Hunan Hung Hungría Hunt Hunter Huntington Huntsville Hurley Hurlingham Hussein Husserl Huston Hutchinson Hutton Huxley ' +
  'Hyatt Hyde Hyderabad Hydra Hypermotion Hyperos HyperOS Hyundai Iago Iapv Iara Iaraf Iata Ibai Ibaté Ibercaja Iberdrola ' +
  'Iberian Iberoamérica Ibex Ibicuy Ibiza Ibrahim Ibsen Ibupirac Icardi Icarus Icaza iCloud Icloud Idaho Idlib Idrissi ' +
  'Ieral Ietam Ifema Ifflinger Ifigenia Iga Ignasi Ignatius Igor Iguazú Iker Ildefonso Illa Illanes Illia Illinois ' +
  'Illuminati Ilo Ilolay iMac Imac Imanol Imax Imei Imelda Imola Imserso Inacif Inácio Inadi Inah Inai Inameh Incaa ' +
  'Inclán Incucai Indalo Indap Indec Independence Indian Indianápolis Indira Inditex Indomet Indra Indy Inec Inegi Ineos ' +
  'Infantino Infobae Infojus Infonavit Inge Inglewood Ingram Ingrid Inia Iniesta Inma Innsbruck Inpe Insfrán Inst ' +
  'Instagram Institut Insúa Inta Intec Intel Interbank Internationale Interpol Inuit Inumet Invap Inza Iñaki Iñigo Íñigo ' +
  'Ioma Ione Iorio iOS Ios Iosper Iowa iPad Ipad iPadOS Ipados Ipanema Ipem iPhone Iphone iPod Ipod Iprem iProfesional ' +
  'Iprofesional Ipsos Ipswich Iquique Irak Irala Iram Iraola Irapuato Iraq Iriarte Iribarren Irina Iriondo Irish Irkutsk ' +
  'Irma Irna Ironman Irvin Irvine Irving Irwin Iryo Isaacman Isabelle Isadora Isapres Ischia Isfahan Ishii Ishikawa Isis ' +
  'Islamabad Ismail Ison Israel Issa Isuzu Italian Italy Itamar Itaú iTunes Itunes Iturbe Iturraspe Ituzaingó Itzá Iuna ' +
  'Iveco Ives Ivo Ivonne Ivoskus Izaguirre Izmir Iztapalapa Izvestia Jac Jack Jackie Jackman Jackson Jacksonville Jacky ' +
  'Jacob Jacobacci Jacobi Jacobo Jacobs Jacobson Jácome Jacqueline Jacques Jadue Jae Jafet Jagger Jaipur Jair Jairo ' +
  'Jakarta Jake Jakob Jalisco Jamal Jamenei Jamie Jana Jane Janeiro Janet Janice Janine Janis Jannik Jansen January Janus ' +
  'Japan Japanese Jáquez Jaramillo Jardine Jared Járkiv Járkov Jarrett Jarry Jarvis Jasmine Jason Jasper Jaume Jauretche ' +
  'Javascript JavaScript Javi Javiera Javkin Jayson Jazeera Jeanette Jeanine Jeanne Jeannette Jeannie Jedi Jeep Jeff ' +
  'Jefferson Jeffery Jeffrey Jeju Jekyll Jelinek Jenefes Jenifer Jenkins Jenna Jenner Jenni Jennie Jennifer Jennings ' +
  'Jenny Jens Jensen Jeremiah Jeremy Jericho Jermaine Jerome Jerry Jersón Jerusalem Jess Jesse Jessica Jessie Jetsmart ' +
  'JetSmart Jewel Jewish Jey Jhon Jhonny Jia Jilin Jill Jime Jimmy Jin Jinping Jjoo Jlo JLo Jnj Joachim Joan Joana Joanna ' +
  'Joanne Joao Jobs Jocelyn Jockey Jodie Joey Jofré Johan Johann Johanna Johannes Johannesburgo Johansson John Johnnie ' +
  'Johnny Johns Johnson Johnston Jokic Jolie Jonah Jong Joni Joomla Joplin Jordania Jordi Jorgelina Josafat Joseba Josef ' +
  'Josefa Joselito Joselu Josep Joseph Josephine Josh Joshua Josiah Josie Joss Jove Joventut Jovi Joyce Jpmorgan JPMorgan ' +
  'Juancho Juancito Juanedzilla Juani Juanita Juanito Juanjo Juanma Júcar Judá Judd Jude Judy Jujuy Jules Juli Juliaca ' +
  'Julianne Julie Julien Juliet Juliette Julius July Jumbo June Juneau Jung Junín Juno Junts Jurassic Jürgen Juri Jus ' +
  'Justice Justin Justine Justiniano Justino Juve Juventus Jxcat JxCat Kabaláh Kabul Kafka Kagoshima Kahlo Kahn Kai Kali ' +
  'Kama Kamal Kamala Kamaz Kamchatka Kandinsky Kane Kang Kangoo Kano Kansas Kant Kanye Kapanga Kara Karachi Karamazov ' +
  'Karamelo Kardashian Kareem Karely Karenina Kari Karim Karime Karin Karl Karla Karlos Karol Karyn Kasparov Kaspersky ' +
  'Kate Katharine Katherine Kathleen Kathryn Kathy Katia Katie Katopodis Katrina Katy Kaufman Kaufmann Kaunas Kawasaki ' +
  'Kaye Kayla Kazajistán Kazakhstan Kazán Keaton Keats Keenan Keiko Keir Keith Kelce Kelley Kellogg Kelsey Kemp Kempes ' +
  'Kendall Kendrick Kenia Kenji Kennedy Kenneth Kenny Kensington Kent Kentucky Kenya Kepler Kern Kerouac Kerr Kerry ' +
  'Kessler Kevlar Keylor Keynes Kfc KFC Khalid Khan Khelif Khomeini Khyber Kia KIA Kicillof Kiczka Kidd Kidman Kiel Kier ' +
  'Kierkegaard Kiev Kigali Kiko Kilimanjaro Kimberley Kimberly Kimi Kimmel Kinder King Kingston Kinsey Kinshasa Kioto ' +
  'Kipling Kipur Kira Kirby Kirguistán Kirk Kirkland Kirsten Kissimmee Kissinger Kitty Klan Klaus Klee Kleenex Klimt ' +
  'Kline Klopp Klusener Knesset Knicks Knight Knorr Knowles Knox Knoxville Kobe Koch Kodak Kodiak Koeman Koh Kohan Kohl ' +
  'Koldo Kolynos Kombat Konex Kong Kongo Konrad Korea Korean Korn Kosiuko Kosovo Kosteki Kovadloff Kraft Kramer Krasnodar ' +
  'Kravitz Kremlin Kreplak Kris Krishna Krista Kristalina Kristen Kristi Kristie Kristin Kristina Kristine Kristy Kroc ' +
  'Kroger Kroos Kropotkin Kruger Kryon Kuala Kubrick Kudelka Kueider Kuga Kuhn Kumar Kun Kung Kunkel Kunming Kuomintang ' +
  'Kurdistán Kuri Kurosawa Kursk Kurt Kusch Kuwait Kwan kWh Kwh Kyiv Kyle Kylian Kylie Kyoto Kyros Kyushu L\'Oréal ' +
  'Labandelú Laborde Labordeta Laboulaye Labruna Lacalle Lacava Lacey Laclau Lacoste Lacroze Lactobacillus Lafayette ' +
  'Laferrere Laferte Lafuente Lagarde Lahore Lai Laia Laiseca Lakeland Lakers Lakewood Lali Laliga LaLiga Lamadrid Lamar ' +
  'Lamarque Lamaze Lamb Lambán Lambayeque Lambert Lamborghini Lamont Lanata Lancashire Lancaster Lancia Land Lando Landon ' +
  'Landry Lang Langley Lanín Lanka Lanthimos Lanús Lanzarote Lanzini Laos Laplace Laporta Laporte Laprida Laredo Lárez ' +
  'Larousse Larraín Larrea Larreta Larroque Larry Lars Larsen Larson Lascano Lasexta Lassie Latam Latham Latinoamérica ' +
  'Latinx Latorre Lau Laudelina Lauder Lauderdale Lauquen Laureano Lauren Laurence Lauri Laurie Lauritto Lavagna Laval ' +
  'Lavalle Lavalleja Lavedra Lavezzi Lavié Lavigne Lavoisier Lavrov Lawrence Lawson Layda Layla Lays Lazarus Lazhar Lazio ' +
  'Lazzarini Leach Leah Lear Leary Lebbos Leblanc Lebron LeBron Lecce Leclerc Ledantes Ledezma Leeds Left Leganés ' +
  'Legarreta Leger Legrand Leguisamo Lehman Lehmann Leibniz Leicester Leiden Leigh Leipzig Leire Leite Leito Lello Leloir ' +
  'Lemaitre Lemoine Lemos Lemuria Lemus Lenia Lenin Lennon Lenny Lenovo Leobardo Leonard Leoncio Leoni Leonid Leonor ' +
  'Leopold Lérida Lerma Lerner Leroy Leslie Lesseps Lester Letizia Letonia Letterman Leuco Lev Levalle Leverkusen ' +
  'Leviathan Levin Levine Levitra Levitt Lewandowski Lewinsky Lewis Lex Lexington Lexus Leyen Leyma Leyva Lezama Liam ' +
  'Líbano Libarona Libby Liberia LibreOffice Licey Licha Lichtenstein Lidl Lidom Lieberman Liechtenstein Liendo Lil Lili ' +
  'Lilia Lilian Lilith Lille Lillian Lillo Lilly Lily Lim Limay Limia Limousin Lincoln Lind Lindor Lindsay Lindsey Lindy ' +
  'Liniers Linkedin LinkedIn Linus Lionel Lipa Lippi Lisboa Lisnovsky Lister Listorti Liszt Little Litto Lituania Liv ' +
  'Liverpool Livia Livingston Livio Lizardo Lizeth Lizzie Lizzy Llaitul Llambías Llanes Llao Llarena Llaryora Lleida ' +
  'Llinás Llíria Llobregat Llop Llorente Lloyd Lluís Lobería Locke Lockheed Lodge Lodi Loeb Loera Loewe Logan Logitech ' +
  'Logroño Lohan Lois Loja Loki Lole Loli Lolita Lollo Lolo Lombard Lonardi London Londoño Long Longobardi Longoria ' +
  'Longvie Lonnie Lopilato Lorca Loredo Loren Lorente Lorenz Lorenzetti Lorenzino Loret Loreto Loretta Lori Lorna ' +
  'Lorraine Losantos Louis Louisa Louise Louisiana Louisville Lousteau Louvre Love Lovecraft Lovelace Lovera Lowe Lowell ' +
  'Loya Lozada Lozoya Luan Luana Luanda Lubbock Lubertino Luc Lucca Lucchetti Lucena Luciani Lucien Lucinda Lucius Lucy ' +
  'Ludwig Lufthansa Luftwaffe Lugansk Lugo Lugosi Luiggi Luigi Luisana Luisiana Luismi Luiz Luka Lukashenko Luke Lula ' +
  'Lules Luli Lulu Lumiere Lumpur Lunati Lunin Lupe Luppi Luque Luro Lusitania Lutero Luther Luthor Luxemburgo Luzuriaga ' +
  'Lydia Lyle Lyme Lynch Lynda Lyndon Lynette Lynn Lynne Lyon Lyons Lyra Lysoform Mabel Macao MacArthur Macaulay Macbeth ' +
  'Macbook MacBook Macchi MacDonald Macedo Mach Machiavelli Machu Macías Macintosh Mack Mackenna Mackenzie Macmillan ' +
  'Macondo Macorís Macron Macy Madagascar Madam Madariaga Madden Maddox Madeira Madeleine Madeline Madelón Madge Madison ' +
  'Madonna Madrazo Madryn Mafalda Maffei Maffía Magaldi Magallanes Magaly Magda Magdeburgo Maggi Maggie Maggio Maglio ' +
  'Magnetto Magni Magnificat Magnus Magnussen Magón Magritte Maguire Magyar Mahdi Mahler Mahmoud Mahmud Mahoma Mahomes ' +
  'Maica Maikel Maimónides Maine Mainz Maipo Maipú Maiquetía Maison Major Majul Maker Maki Makro Malabrigo Malagón Malal ' +
  'Malamud Malargüe Malasia Malawi Malaysia Malba Malcolm Maldivas Malibu Malik Malinche Malley Mallorca Mallory Malone ' +
  'Malosetti Malpica Malraux Malthus Malú Maluma Malvina Malvinas Mamaní Manabí Manacor Managua Manaos Manchester ' +
  'Mancinelli Mancuello Mandelbrot Mandeville Mandiyú Mandy Maneiro Manel Manfred Mangeri Mangione Manhattan Manini ' +
  'Manises Manizales Manley Manlio Mann Mannheim Manning Manny Manresa Manrique Mansfield Manson Mante Mantecol Manu ' +
  'Manzi Manzo Mañueco Mapfre Mapuce Maputo Maqueda Maquiavelo Maracaibo Maracay Maradona Marambio Maranello Marat ' +
  'Marathon Marbella Marc Marcano Marce Marcel Marcelino March Marchand Marchena Marchesín Marcia Marconi Marcovecchio ' +
  'Marcus Marcuse Marduk Marechal Marelli Mareque Margaret Marge Margot Marguerite Mari Marí Mariah Marian Marianne ' +
  'Marías Mariátegui Maricarmen Maricela Marichal Marie Marieta Marileidy Marilen Marilyn Mariña Mariño Marion Mariotto ' +
  'Maripily Maris Marisela Marissa Maritain Mariupol Marius Marjorie Mark Markham Markle Marko Marks Markus Marlaska ' +
  'Marlboro Marlene Marley Marlin Marlon Marlowe Marne Marolio Maroto Marple Marquis Marrakech Marrero Marriott Marroc ' +
  'Mars Marsella Marset Marsh Marsha Marshall Martearena Martel Martelli Martha Martí Martial Martini Martino Martorell ' +
  'Martos Marty Maru Maruja Marvel Marvin Marx Mary Maryland Mascardi Mascherano Maschwitz Maserati Mass Massachusetts ' +
  'Massanassa Massenet Massera Massey Massimo Massita Massot Mastercard MasterCard Masterchef MasterChef Masters ' +
  'Mastronardi Matarazzo Mataró Matarraña Matba Mateos Mateu Matheson Matheu Matheus Mathew Mathews Mathias Mathieu ' +
  'Mathis Mati Matienzo Matilda Matisse Matlab Matt Mattel Matteo Matthei Matthew Matthews Matthias Mattie Mattos ' +
  'Maturano Maturín Matus Maud Maugham Maui Maupassant Mauri Maurice Mauritania Maurizio Mavis Maxi Maxiconsumo ' +
  'Maximilian Maxine Maxwell Mayan Maybelline Mayer Maynard Máynez Mayol Mayorga Mayorkas Mayotte Mays Mayte Mayweather ' +
  'Mazatlán Mazda Mazón Mazzini Mbappé Mburucuyá Mcafee McAfee McAllen McBride McCain Mccarthy McCarthy Mccartney ' +
  'McCartney McConnell McCormick McCoy McDaniel Mcdonald McDonald McDonald\'s Mcdonalds McDonalds McDonnell McDowell ' +
  'McEnroe McGowan Mcgregor McGregor McGuire McIntosh McIntyre McKay McKee McKenzie McKinley McKinney Mckinsey McKinsey ' +
  'Mclaren McLaren McLaughlin McLean McLuhan McMahon McNamara McPherson McQueen Meade Meadows Mecklenburg Medea Medel ' +
  'Medellín Medford Mediaset Mediatek MediaTek Medicaid Medici Medifé Mediterranean Medvedev Megadeth Megan Megane ' +
  'Megatone Megaupload Meghan Meier Meiji Meir Mejía Mejías Méjico Mejide Mekong Melania Melanie Melano Melba Melbourne ' +
  'Melchior Melchor Melella Mélenchon Meléndez Melendi Meli Meliá Melinda Melissa Melo Melody Meloni Melville Melvin ' +
  'Memphis Menchaca Mencho Mencía Mencken Mendel Mendelssohn Mendicrim Mendieta Mendiguren Menezes Mengele Menorca ' +
  'Menotti Mensa Mentos Mercadolibre MercadoLibre Mercadona Mercadopago MercadoPago Mercator Mercer Merchan Merchán Merck ' +
  'Mercosur Mercury Meredith Merello Merentiel Mérida Merkel Merlot Mernes Merrick Merrill Merritt Merton Merval Mery ' +
  'Meryl Mesopotamia Messi Messiaen Mestalla Mestre Metlife MetLife Metrobús Metrogas Metrovalencia Metrovías Mette Metz ' +
  'Mexicali Mexican Meyer Meyers Mhoni Miami Micah Miceli Mich Michael Michel Míchel Michelangelo Michele Micheli ' +
  'Michelin Michelle Michetti Michigan Míchigan Michlig Michoacán Mick Mickey Micky Micronesia microSD Microsd Microsoft ' +
  'Midagri Middleton Middletown Midland Mieres Migliore Miguens Mijaíl Mijares Mikati Mike Mikel Mikhail Miki Miko Mila ' +
  'Milani Mildred Milei Miley Milford Militao Milka Milkaut Mill Miller Millet Millie Mills Milne Milo Milosevic ' +
  'Milwaukee Mimi Mimí Mindy Minedu Mineiro Ming Minh Minneapolis Minnesota Minnie Minolta Minotauro Minsa Minsk Minujín ' +
  'Miquel Mirabal Miraflores Miralles Miramar Mireia Miret Mireya Mirinda Mirna Mirtha Misael Mislata Miss Mississippi ' +
  'Missouri Missy Mistol Mitch Mitchel Mitchell Mitsubishi Mitterrand Mitty Miura Mixteca Miyazaki Moana Mobil Mobile ' +
  'Mobutu Moby Moccero Mochi Moctezuma Modi Modigliani Modric Mogul Mohamed Mohammad Mohammed Mohawk Moira Mojave ' +
  'Moldavia Molinari Moll Molly Molnar Moloch Mombasa Mompó Mónaco Monagas Moncada Moncayo Moncho Moncloa Monclova Monday ' +
  'Mondeo Mondino Mondragón Mondrian Monegros Monet Monex Monfils Monforte Monge MongoDB Mongolia Moni Monique Monk ' +
  'Monono Monreal Monroe Monroy Monsalve Monsanto Monserrat Monsieur Mont Montaigne Montalbán Montalvo Montaner Montañez ' +
  'Montaño Monteagudo Montecarlo Monteiro Monterey Monterrico Montesquieu Montessori Monteverde Monteverdi Montevideo ' +
  'Montgomery Monticello Montijo Montilivi Montoro Montoya Montpellier Montreal Montse Montserrat Montt Monty Monza Monzó ' +
  'Moodle Moody Moog Moon Mooney Moore Moquegua Moraes Morant Morante Morata Moravia Moreira Morelia Morelos Morente ' +
  'Moreyra Morgado Morgan Moriarty Morin Moritán Morla Morley Morocco Morresi Morris Morrison Mort Morte Mortensen ' +
  'Mortimer Morton Mosaic Mosconi Moscoso Moscú Moses Mosley Mosquera Moss Mossad Mossos Móstoles Mosul Motogp MotoGP ' +
  'Motomel Motorola Motown Motril Motta Motul Mouliaá Moulinex Mount Moura Mouras Mourinho Movistar Moyobamba Mozambique ' +
  'Mozart Mpa Mpox Muaa Mubarak Muface Mugabe Muhamad Muhammad Muiño Mulino Muller Mulligan Mullins Mulroney Mumbai ' +
  'Mumford Munch Munguía Múnich Munro Muñiz Murat Murdoch Murguía Murialdo Muriel Murray Murrieta Musashi Musetti Museu ' +
  'Musimundo Musk Mussi Musso Mussolini Mussorgsky Myanmar Myers Myles Myra Myriam Myrna MySpace MySQL Mysterio Mza ' +
  'Nabokov Nadal Nader Nadine Nagasaki Nagoya Nagus Nagy Nahle Naiara Naim Naira Nairobi Nájera Nalbandian Naldo Namibia ' +
  'Nando Nanette Nani Nanjing Naomi Napier Nápoles Napoli Nápoli Napster Nara Narcissus Nardi Narendra Nariño Narnia ' +
  'Narvaja Nasdaq Nash Nashville Nasif Nasralá Nasrallah Nassau Nassr Natacha Natalie Natalio Nataly Natanael Natasha ' +
  'Nate Nathalie Nathan Nathaniel Nati Nation Naturgy Naucalpan Nauru Nautilus Navalni Navalny Navantia Navarrete Navone ' +
  'Navy Nayarit Nayib Nazaret Nazareth Neal Nebbia Nebraska Nebulossa Necaxa Necochea Neeson Nefertiti Negev Negreira ' +
  'Nehru Neil Neill Neira Nell Nelly Nelson Némesis Nemo Nepal Nero Neruda Nery Nescafé Nesquik Nestlé Netanyahu Netflix ' +
  'Netherlands Netscape Neuer Neumann Neuquén Neuralink Neurus Nevis Newark Newbery Newcastle Newell Newell\'s Newey ' +
  'Newman Newport NeWS Newsom Newsweek Nextel Neymar Nezahualcóyotl Nguyen Niagara Nibiru Nic Niccolo Nice Niceto ' +
  'Nicholas Nichols Nicholson Nick Nickelodeon Nicki Nicky Nico Nicola Nicolai Nicosia Nicoya Nidera Nielsen Nietzsche ' +
  'Nievas Nigel Níger Nigeria Nightingale Nigro Nihuil Nike Nikita Nikkei Nikki Nikola Nikolai Nikon Nilda Nilo Nimrod ' +
  'Nini Niní Nintendo Nio Nippon Niro Nisman Nissan Niurka Nivea Nixon Niza Noaa Noah Noam Noblex Noboa Nocheros Nodal ' +
  'Noel Noetinger Nogoyá Nogueira Noia Nokia Nola Nolan Nolasco Nole Norbert Nordelta Nordic Norfolk Noriega Normand ' +
  'Normandía Noroña Norris Norteamérica North Northrop Northwest Norton Norwegian Norwich Nosferatu Nostra Nostradamus ' +
  'Notion Notre Nottingham Nou Nouel Nouvelle Novartis Novell November Novoa Noya Noyce Numbers Nunez Nürburgring ' +
  'Nuremberg Nuseirat Nutella Nvidia NVIDIA Nxt Oahu Oakland Oakley Oaxaca Obama Obamacare Obando Obeid Oberá Oberto ' +
  'Oblak Obradoiro Ocampos Ocaña Occam Occident Ocde Ocha Ochoa Ocon Octavia October Odarda Odebrecht Odell Odesa Odessa ' +
  'Odesur Odex Odín Odiseo Odysseus Odyssey Oesterheld Ofelia Offenbach Ogando Ogden Ohio Ohtani Oiea Okinawa Oklahoma ' +
  'Oktoberfest Olaf Olascoaga Olavarría Olave Olazábal Oldenburg Oldman Oldsmobile Oleg Oleksandr Olguín Olimpia Olímpic ' +
  'Olive Oliver Oliverio Olivetti Olivier Ollanta Ollie Olsen Olson Oltra Olvera Olympia Olympiacos Olympic Olympics ' +
  'Olympique Olympus Omaha Omán Omic Omint Omix Onamet Onassis Oncativo Onedrive OneDrive Ónega Oneplus OnePlus Onetti ' +
  'Onganía Onieva Onlyfans OnlyFans Onofrio Ontario Ontinyent Opal Opel Openai OpenAI OpenOffice Opep Oppenheimer Oppo ' +
  'Oprah Optimus Oracle Orán Orange Orban Orbán Orbis Ordaz Ordesa Orduna Oréal Oregón Oreiro Orellano Orense Orestes ' +
  'Orfeo Orient Orihuela Orinoco Oriol Orione Orizaba Orleans Orly Ormaechea Oroño Oropeza Oropouche Oroz Orozco Orrego ' +
  'Orsi Orson Orta Ortelli Ortigoza Ortigueira Oruro Orwell Osage Osaka Osama Osasuna Osborne Oscar Osceola Oscorima Osde ' +
  'Oseguera Osella Osiris Oslo Osma Osman Osmar Osorno Ospina Ospreay Oster Ostos Oswald Oswaldo Otamendi Otan Otárola ' +
  'Otegi Othacehé Othello Otis Ottaviano Ottawa Otto Ouigo Ouija Ourense Outlook Ovalle Ovidio Owen Owens Oxfam Oxford ' +
  'Oxnard Oxxo Oyarbide Oyarzo Ozempic Ozuna Pablito Pacha Pachamama Pachano Pacho Pachuca Pacific Pacino Packard Padang ' +
  'Padua Padula Paenza Pagani Paganini Page Pagella Pagés Pagni Paidós Paige Paine Paiporta Paiva Pak Paka Pakapaka ' +
  'Pakistán Paladini Palais Palancia Palantir Palau Palermo Palestine Pallares Palmeiras Palmer Palmieri Palmira Paltrow ' +
  'Pami Pampers Pamplona Panam Panasonic Pando Pandora Panfilov Pani Paniagua Panini Pantaleón Pantene Pantoja Pantone ' +
  'Paolini Paolo Paoltroni Pappo Papúa Paradise Paramount Paraná Paranacito Parera Pareto Parker Parkinson Parks ' +
  'Parlament Parliament Parma Parodi Parolin Parrilli Parrish Parsifal Parsons Pasadena Pasapalabra Pasco Pasquale ' +
  'Pasquel Passalacqua Passarella Passat Passerini Passion Passucci Pasteur Pastrana Patagonia Patagonian Patana Patel ' +
  'Paterson Patri Patrice Patrick Patronelli Patsy Patterson Patti Pattinson Patton Patty Patxi Paty Pátzcuaro Pau Paul ' +
  'Paúl Paulette Pauli Pauline Paulinho Paulino Paulo Pavarotti Pavel Pavlov Pavlovsky Pax Paxton Payllalef Payne Paypal ' +
  'PayPal Paysandú Pccomponentes PcComponentes Peabody Peace Pearl Pearson Pecco Peck Peckinpah Pedernera Pedidosya ' +
  'PedidosYa Pedri Pedrito Peel Pegasus Peggy Peguero Pehuajó Pehuamar Pehuén Pehuenia Peirano Peirce Pekerman Pekín ' +
  'Pelayo Peleteiro Pelicot Pélicot Pelosi Pemex Penderecki Penélope Penn Penna Pennington Pennsylvania Penny Pensacola ' +
  'Pensilvania Pentecostal Pentium Penzo Peñaloza Peñarol Peppo Pepsi Pepsico PepsiCo Peraza Perazzo Percival Percy ' +
  'Perdomo Pere Perea Pereiro Perelló Perelman Peres Peretti Pergolini Pericles Peris Perkins Perl Perlongher Perm Pernía ' +
  'Perón Perotti Perrando Perrier Perry Perseo Pershing Persia Persicco Perte Perth Pesaj Pesatti Peshawar Peskov ' +
  'Pesqueira Pessoa Peter Peterhansel Peters Petersburgo Petersen Peterson Petit Petracchi Petri Petro Petrobras Petrona ' +
  'Petronas Petroperú Pettovello Petty Peugeot Pezeshkian Pezzella Pfizer Pharma Phelps Phev Phil Philadelphia Philco ' +
  'Philip Philippe Philips Phillip Phillips Phipps Phoebe Phoenix Photocall Photoshop Piaf Piaget Piaggio Piastri Piatti ' +
  'Piazza Piazzolla Picanya Picasso Piccardo Picchu Pichardo Pichetto Pichincha Pichu Pichuco Pickett Pickford ' +
  'Piedrabuena Pierce Pierini Piero Piérola Pierre Pierri Piglia Pigna Pignatelli Pigüé Pike Pilates Pilato Pilcomayo ' +
  'Pilgrim Pili Pimentel Pinal Pinamar Pincus Pinedo Pinochet Pinterest Pinti Piñeiro Piñera Piñero Piñeyro Piotr Piquín ' +
  'Pirandello Pirané Pirelli Piriápolis Pirovano Pirri Pistorius Pitágoras Pitbull Piti Pitt Pittman Pittsburgh Piumato ' +
  'Piura Pixar Pizzi Pizzini Pizzolito Pla Plá Planck Plasencia Playadito Playboy Playstation PlayStation Plessis ' +
  'Plottier Plusbelle Pluspetrol Pluto Plymouth Poblet Poblete Poccard Pochettino Podestá Poett Pogacar Poggio Pogo ' +
  'Poirier Poirot Pokémon Pokrovsk Polanco Polanski Polaris Polaroid Pole Poli Polino Polisario Polk Pollard Pollock ' +
  'Polly Pollyanna Polosecki Poltava Pombo Pomerania Pomona Pompei Pompeya Ponciano Ponferrada Pons Pont Pontes ' +
  'Pontevedra Pontiac Ponzio Pooh Poole Popayán Popeye Popper Poppins Porcel Porfirio Porres Porriño Porsche Port Porter ' +
  'Portia Portland Portman Portsmouth Poseidón Potemkin Potomac Potsdam Potter Potts Pou Pound Poussin Powell Powerade ' +
  'Powerball Powerpoint PowerPoint Powers Pozzer Pozzo Prada Pradales Praga Praia Pratt Pratto Pravda Praza Pres Prescott ' +
  'Presley Presman Preston Preto Price Prince Princeton Princi Pringles Prius Prix Procés Procter Profeco Prohens ' +
  'Prometeo Prometheus Promisorio Proust Provence Providence Prozac Prudential Prüne Psico Psoe Psuv Psyche Puán Pucallpa ' +
  'Pucará Puccini Puch Pucheta Pucón Puelo Pueyo Pueyrredón Pugh Puig Puigdemont Pujol Pujols Pulitzer Pullaro Pullman ' +
  'Pulti Pulver Pulzo Pumpido Punch Punjab Puntarenas Pupo Purcell Purdue Puricelli Purmamarca Pushkin Pusineri Putellas ' +
  'Putin Putnam Puyehue Pwc PwC Pyongyang Python Qaeda Qali Qassam Qatar Qlikview Quaid Qualcomm Quattro Quds Quebec ' +
  'Queen Queens Queensland Quemú Queno Quentin Quequén Querétaro Quetzalcóatl Quetzaltenango Quezada Quijano Quiles ' +
  'Quimili Quimsa Quincy Quinn Quinquela Quintela Quinterno Quinton Quirinal Quirno Quirós Quisqueya Rabat Rabin ' +
  'Rabinovich Racedo Rachael Rachel Rachid Racine Racing Radamel Radcliffe Radeon Radonich Rafah Rafecas Raffo Raful Rahm ' +
  'Raimundo Raisi Rajoy Raleigh Ralph Ramada Ramallo Ramaswamy Ramayana Rambo Ramis Ramsar Ramsay Ramsey Rancagua Ranco ' +
  'Rand Randal Randall Randazzo Randi Rando Randolph Randy Rangel Rankin Raoul Rapanui Raphael Raphinha Rapipago Rappi ' +
  'Rasetto Rasmussen Rasputin Rasta Ratzinger Rauch Rauw Raval Ravel Ravelo Rawson Raymond Raymundo Reading Reagan Reale ' +
  'Realme Reba Rebe Rebecca Rebeur Recalde Recep Recife Recondo Recopa Reddit Redford Redgrave Redmi Redmond Redondela ' +
  'Redrado Reebok Reed Reese Reeves Reggie Reginald Regino Regueiro Reich Reilly Reinaldo Reinhardt Reinhold Reitman ' +
  'Rembrandt Remington Rena Renaissance Renán Renar Renault Rendón René Renee Renfe Renner Rennes Renoir Rentería Renzi ' +
  'Repetto Reporter Repsol Restrepo Resveratrol Retegui Reuben Reus Reutemann Reuters Revere Revlon Rexona Reyna Reynaldo ' +
  'Reynolds Reynosa Reynoso Rhea Rhode Rhodes Rhodesia Riad Riazor Riba Ribadavia Ribas Ribeira Ricard Ricardito Riccardo ' +
  'Ricchieri Ricciardo Rich Richar Richard Richards Richardson Richelieu Richie Richmond Richter Rick Ricky Riddle Ride ' +
  'Ridley Riga Riggs Righi Right Rigi Rigoberto Rigoletto Rihanna Riley Rilke Rimbaud Rinconete Ringuelet Riobamba Ripley ' +
  'Ripoll Riquelme Rishi Risso Risto Ritchie Ritondo Ritter Ritz Riu Rivadavia Rivarola River Riveros Rivers Riverside ' +
  'Riviera Rivoira Riyadh Roach Robbie Robbins Robby Roberson Robert Roberta Roberts Robertson Robespierre Roblox Robson ' +
  'Robyn Rocamora Rocca Rocco Roccuzzo Rocha Roche Rochelle Rochester Rockefeller Rockies Rockstar Rockwell Rocky ' +
  'Rodalies Roddick Roderick Rodgers Rodin Rodman Rodney Rodri Rodrygo Roemmers Rofex Roffo Rogel Roger Rogers Roggio ' +
  'Roglic Roh Roig Roku Roland Rolandi Rolex Rolfi Rolland Rollins Romagnoli Romain Romanov Romareda Romay Rome Romeu ' +
  'Rommel Romney Rómulo Romulus Ronald Ronaldinho Ronaldo Roncaglia Rondeau Rondina Ronnie Ronny Rooney Roosevelt Root ' +
  'Rorschach Rorty Rory Rosalind Rosalinda Rosamonte Rosaura Rosberg Rosell Rosello Rosemary Rosendo Rosenfeld Rosenzweig ' +
  'Rosetta Rosh Rosie Rosina Ross Rossa Rossini Rosso Rostov Roswell Roth Rothko Rothschild Rotterdam Rottweiler Roulet ' +
  'Rourke Rousseff Routh Rove Rover Rovira Rowe Rowland Rowling Roxanne Roxy Royal Royce Rozalén Ruanda Rubalcaba Rubens ' +
  'Rubik Rubinstein Ruby Rucci Ruckauf Rüdiger Rudolf Rudolph Rudy Ruffalo Rufus Ruggeri Rui Rulfo Rull Rulli Rumania ' +
  'Rumanía Rumsfeld Rupert Rush Rushdie Ruskin Russ Russel Russell Russia Russian Rusty Rutgers Rutherford Rutini Rutte ' +
  'Ruud Ruz Ryanair Ryder Ryzen Saá Saab Saad Saar Saarinen Saba Sabadell Sabalenka Sabatella Sabatini Sabato Sábato ' +
  'Sabattini Sabbatella Sabbath Sabella Sabin Sabine Saborido Sacachispas Sachs Sada Sadaic Sadar Sadat Saddam Sade Sadie ' +
  'Sadir Sadop Sagan Saguier Sagunt Sagunto Saha Sáhara Sahel Saieg Saiko Saintout Sainz Saiz Sakai Saki Sakura Saladix ' +
  'Salah Saldaña Saldívar Saldungaray Saleh Salem Salerno Salesforce Salinger Salisbury Salk Sallent Salliqueló Sally ' +
  'Salsipuedes Salut Salvatierra Salvatore Salvini Salzburgo Samaná Samantha Sami Samid Samir Sammy Samoa Samper Sampson ' +
  'Samson Samsonite Samsung Samu Samui Samur Sancor SanCor Sancti Sand Sandero Sanders Sandino Sandler Sandrini Sandro ' +
  'Sandy Sanford Sang Sanger Sanguinetti Sanmartín Sansores Sant Santamaría Santamarina Santayana Santi Santillana ' +
  'Santilli Santiváñez Sanxenxo Sanz Sapem Sapporo Saprissa Sarabia Sarah Sarajevo Saramago Sarasota Saravia Sareb Sarita ' +
  'Sarkozy Sarli Sarlo Sarsfield Sársfield Sartre Saskatchewan Sasso Satipo Satriano Saturday Saturn Sauber Saucedo Saulo ' +
  'Saunders Saura Sava Savage Savannah Saveiro Savio Savoy Sawyer Saxon Sayago Sayyed Sbaraglia Sbase Scaglione Scala ' +
  'Scalabrini Scaloni Scan Scania Scarborough Scariolo Scarlatti Scarlett Schaeffler Schattmann Schelotto Schengen ' +
  'Schiaparelli Schiaretti Schiavi Schick Schiller Schindler Schlesinger Schnauzer Schoenberg Schoklender Scholz ' +
  'Schopenhauer Schroeder Schubert Schultz Schulz Schumacher Schumann Schumer Schumpeter Schwab Schwank Schwartzman ' +
  'Schwarzenegger Schweitzer Sciurano Scocco Scola Scorpio Scorsese Scotch Scotiabank Scotland Scott Scottie Scottish ' +
  'Scotto Scottsdale Scrabble Scranton Scrooge Sears Seaside Seattle Seba Seballe Sebas Sebastien Sébastien Sebin Secco ' +
  'Secheep Sectur Sedaví Sedena Seder Sedronar Segob Segorbe Segre Segway Seibo Seiko Seine Seinfeld Seisdedos Seivane ' +
  'Selassie Selena Selim Sellers Selma Semar Semarnat Semefo Sémper Senamhi Senapred Senasa Sendai Senegal Seniat Senne ' +
  'Sennett Sentra Seoane Sepahua Sepi Seprona Sept September Sepúlveda Serbian Serdán Seremi Sergas Sergei Sergey Sergi ' +
  'Serguéi Serrat Sertal Serú Servei Servel Servet Serviddio Servini Sessa Seth Seúl Seuss Severino Sevilla Sexton ' +
  'Seychelles Seyfried Seymour Sgae Shaanxi Shackleton Shaffer Shah Shaker Shakespeare Shakira Shandong Shane Shanghai ' +
  'Shanghái Shannen Shannon Shapiro SharePoint Sharif Sharon Sharp Sharpe Shasta Shaun Shavuot Shaw Shawn Shea Sheeran ' +
  'Sheffield Sheila Shein Sheinbaum Shelby Sheldon Shell Shelley Shelly Shelton Shenzhen Shepard Shepherd Sheppard ' +
  'Sheraton Sheridan Sherlock Sherman Sherpa Sherry Sherwood Sheryl Shetland Shields Shikoku Shiloh Shimano Shinto Shiraz ' +
  'Shirley Shiva Shockley Shohei Shorthorn Showmatch ShowMatch Shrek Shui Shyamalan Shylock Siam Sian Siberia Sica ' +
  'Sichuan Sicilia Siciliani Sidney Sídney Siegel Siemens Sigen Sigmund Sigourney Silas Silenoz Sileoni Silveira Silvera ' +
  'Silverio Silverstone Silveyra Silvina Simaski Simenon Simeone Simmons Simone Simonetti Simpson Simpsons Sims Sinaí ' +
  'Sinaloa Sinatra Sinbad Sinclair Síndic Singapore Singapur Singer Singh Singleton Sinner Sinopharm Sinwar Sioux ' +
  'Siracusa Siri Sirius Sisi Sitges Siucho Siva Sívori Sixtina Sixto Skechers Skinner Skip Skoda Skye Skype Slack Slater ' +
  'Slezack Sloan Sloane Smackdown SmackDown Small Smata Smirnoff Smithsonian Smolensk Smotrich Snake Snapchat Snapdragon ' +
  'Snell Snoopy Snow Snowden Snyder Sobisch Sobral Sochi Sócrates Sodi Sodimac Sodoma Sofi Sofovich Softguard Soho Sokol ' +
  'Solari Soldati Soleil Soleimani Solomon Solórzano Solution Somalia Sommer Somoza Sonja Sonny Sonsoles Sontag Sony ' +
  'Sonya Sophia Sophie Sora Soraya Sorbonne Sorloth Sorolla Sorribes Sotomayor Sousa South Southampton Southgate ' +
  'Southwest Souto Soviet Soweto Soyuz Spacex SpaceX Spain Spanish Sparks Sparta Spartacus Spataro Spb Spears Spegazzini ' +
  'Spence Spencer Spiderman Spielberg Spinelli Spinoza Spinozzi Spíritus Spiro Spock Sportback Sportivo Spotify Spotorno ' +
  'Springfield Springsteen Sprite Sputnik Squibb Stacey Stacy Stade Stafford Stalin Stallman Stallone Stamford Stan ' +
  'Stanford Stanislavsky Stanley Stanton Staples Starbucks Stark Starliner Starlink Starlite Starmer Starr Starship ' +
  'Staten States Steele Steelers Stefan Stefani Stefano Stéfano Stegen Stein Steiner Stellantis Stendhal Stephan Stéphane ' +
  'Stephanie Stephen Stephens Sterling Stern Steve Steven Stevens Stevenson Stevie Stewart Stirling Stockhausen Stockholm ' +
  'Stockton Stoessel Stolbizer Stoltenberg Stone Stonehenge Storni Stout Strada Stradivarius Strasbourg Strauss ' +
  'Stravinsky Streep Streisand Strickland Strong Stuart Sturzenegger Stuttgart Suar Suardi Suazo Subaru Subway Sudáfrica ' +
  'Sudamérica Sudán Sudoku Suecia Suescun Suez Suffolk Sugef Sugus Suharto Suipacha Sujarchuk Suk Suleiman Sulla Sullana ' +
  'Sullivan Sumampa Sumatra Summer Summers Sumner Sunak Sunchales Sundance Sunday Sung Superbowl Supercopa Superliga ' +
  'Superman Supervielle Suquía Suramérica Suran Surat Surinam Suriname Susan Susanna Susanne Susie Sussex Suteba Suterh ' +
  'Sutherland Sutton Suva Suzanne Suzhou Suzy Svalbard Svelty Sven Swanson Swatch Sweeney Sweet Swiatek Swift Swinton ' +
  'Swiss Sydney Sykes Sylvester Sylvia Sylvie Symbian Syracuse Syriza Szpolski Tabaré Taboada Taborda Tabossi Tabriz ' +
  'Táchira Tacna Tacoma Tacuarembó Tacuarí Taddei Tadej Taekwon Tafí Tafirol Taft Tagle Tagliafico Tagore Tahiti Tahoe ' +
  'Tahrir Taiana Tailandia Taipéi Taiwán Talavera Talbot Talca Talcahuano Talgo Tallahassee Talleyrand Talmud Tamaulipas ' +
  'Tamayo Tami Tamil Tammy Tampa Tampico Tanco Tandil Tang Tánger Tania Tanner Tanti Tanya Tanzania Tapachula Tapatalk ' +
  'Taragüí Tarantino Tarapacá Tarapoto Tarazona Tarek Targaryen Tarija Taringa Tarragona Tartagal Tarzán Tasha Tashkent ' +
  'Tasmania Tass Tatengue Tati Tatis Tatum Taurus Tavares Tavella Taveras Taxco Tayyip Tbilisi Tchaikovsky Teatre Tebas ' +
  'Techint Technicolor Tecnópolis Tecomán Teddy Tedros Tegucigalpa Teherán Tehuacán Tehuantepec Teide Tejeda Tejerina ' +
  'Tekashi Tekis Télam Telcel Telecom Telefe Telegram Telén TelePrompter Telerman Teleshow Telesur Tell Tella Tellado ' +
  'Tellechea Teller Téllez Telmex Telmo Temperley Temuco Tenembaum Tenerife Tennessee Teotihuacan Tepic Terán Tere Terelu ' +
  'Terence Teri Termidor Ternium Terra Terrabusi Terragno Terranova Terrassa Terrell Terrence Terri Terry Teruel Tess ' +
  'Tessa Tetris Tetuán Tevez Texaco Texcoco Thai Thales Thalía Thames Thanh Thani Thanksgiving Thatcher Thea Thelma Theo ' +
  'Theodore Theresa Theron Thierry Thomas Thompson Thomson Thor Thornton Thorpe Thüer Thule Thunderbird Thurman Thursday ' +
  'Thyssen Tiafoe Tianjin Tiberius Tíbet Ticketbis Ticketek Ticketmaster Tide Tiendanube Tiffany Tijuana Tiktok TikTok ' +
  'Tilcara Tilisarao Tillman Timberlake Timberwolves Timbúes Timerman Timmy Timor Timoteo Timothy Timur Tincho Ting Tingo ' +
  'Tini Tinogasta Tipnis Tiresias Tirol Titanic Titicaca Titina Tiziano Tlalnepantla Tlaloc Tlalpan Tlatelolco Tlaxcala ' +
  'Toay Tobago Tobio Toblerone Toby Tocqueville Tocuyito Todd Toddy Todomoda Tognoli Togo Tohá Tokio Tokugawa Tokyo ' +
  'Tolhuin Tolima Tolkien Tolo Tolosa Toloza Toluca Tomasa Tomba Tommy Tompkins Tomy Tonelli Toni Tony Toño Topline ' +
  'Topper Topsy Topuria Torá Torah Toranzo Torcuato Toribio Torino Toriyama Tornquist Toronto Torquemada Torrelavega ' +
  'Torrendell Torrens Torrevieja Torrijos Torvalds Toscanini Toshiba Tota Toti Toto Tottenham Toty Toulouse Toussaint ' +
  'Tovar Townsend Toynbee Toyoda Toyota Traberg Tracy Trafalgar Trafford Trafic Traful Tramontina Tran Trankels ' +
  'Transylvania Traslasierra Traverso Traviata Travis Travolta Trebolense Tregar Trejo Trelew Trello Trenel Trent Trento ' +
  'Trenton Trevelin Trevi Treviño Trevor Trey Trezeguet Triana Tricia Trident Trieste Trimarco Trinity Tripadvisor ' +
  'TripAdvisor Trisha Tristán Trocadero Troglio Troilo Troncoso Tropicana Trotsky Trotta Troy Troyes Trucco Trudeau ' +
  'Trueba Truffaut Trulalá Truman Trump Truth Tsitsipas Tsonga Tsunoda Tucker Tucson Tucu Tucumán Tudela Tudor Tuenti ' +
  'Tuesday Tula Tull Tullio Tulsa Tuluá Tulum Tumbaya Tumini Tunuyán Tuñón Tupperware Tupungato Turia Túria Turín Turing ' +
  'Turingia Turk Türk Turkish Turner Turull Tuscaloosa Tutu Tuvalu Tuxpan Tuxtla Tuyú Tuzos Tuzzio Twain Tweed Twitch ' +
  'Twitter Tyc TyC Tyler Tyre Tyrone Tyson Uacj Uade Uader Uaeméx UAEMéx Ualá Uanl Uasd Uatre Úbeda Uber Ubisoft Ubrique ' +
  'Ubuntu Uca Ucam Ucayali Uces Udai Udaondo Udec Udelar Udi Udinese Uefa Uepc Ufpa Ugalde Uganda Ugel Uicn Ulloa Ulrich ' +
  'Ulster Umag Umaña Umberto Umbro Unafut Unai Unam Unamuno Unasur Unco Uncuyo UNCuyo Undav Underwood Unesco Unicaja ' +
  'Unicef Unicen Unicenter Unilever Unitronic Universidade Universitat Univision Univisión Unju Unlu Unne Unnoba Unpa ' +
  'Unsa Unsam Unzué Uñac Uocra Upn Urania Urba Urban Urbina Urdaneta Urdinarrain Ureña Urgell Uribe Uriburu Urondo ' +
  'Urquijo Urribarri Ursa Urtasun Urtubey Urú Uruapan Uruguay Urzúa Usaid Usain Usal Uscis Usda Usenet Ushuaia Usman ' +
  'Uspallata Ustari Ustarroz Usyk Utah Utebo Utep Utiel Utrecht Utuado Uvasal Uyuni Uzbekistán Vader Valcheta Valdebebas ' +
  'Valdeorras Valderrama Valdespartera Valdosta Valdoviño Valente Valenti Valentine Valera Valeri Valerie Valero Valery ' +
  'Valhalla Valkyrie Vall Valladolid Vallarta Vallecano Vallecas Valledupar Vallejo Valls Valois Valparaíso Valverde ' +
  'Vance Vancouver Vandenbroele Vanderbilt Vanegas Vanessa Vangioni Vans Vanuatu Vanzetti Varanasi Varese Varsovia ' +
  'Vasconcelos Vásquez Vatican Vaughan Vaughn Vecchia Vecchio Vedanta Vedia Veiga Veladero Velarde Velasco Velazco Velcro ' +
  'Vella Velma Veloster Venancio Venegas Venezia Venice Venustiano Veracruz Veraguas Verástegui Verbeek Verbitsky ' +
  'Verdaguer Verdasco Verdi Vergara Verín Verizon Vermont Verna Verne Vernet Vernon Vero Verona Veronese Versace ' +
  'Versailles Versalles Verstappen Vescovile Vespa Vesta Vesubio Vettel Viagra Viale Viamonte Viana Vicent Vicentico Vich ' +
  'Vichy Vicki Vicky Victorica Victorino Victorio Videla Vido Viedma Viel Viena Vienissima Vienna Vietnam Vieytes Vigna ' +
  'Vignolo Vigo Viktor Vila Vilanova Vilaplana Vilar Vilas Vilella Villafranca Villagra Villagrán Villaguay Villahermosa ' +
  'Villalonga Villalva Villamarín Villamil Villanova Villar Villarejo Villarino Villarroel Villarruel Villatoro ' +
  'Villaverde Villavicencio Villena Villeneuve Villiers Villone Vilma Vimeo Vin Vince Vincenzo Vinci Vingegaard Vinicius ' +
  'Vinícius Vinson Viñales Violet Virasoro Virgil Virgilio Vishnu Vitali Vitara Vithas Vitoria Vitro Vittorio Vivaldi ' +
  'Vivanco Vivienne Vix Vizcarra Vlad Vladivostok Vmware VMware Vodafone Vodanovic Vogel Vogue VoIP Volaris Voldemort ' +
  'Volga Volkanovski Volker Volkswagen Volodimir Volodímir Volodymyr Volpe Volpi Volta Voltaire Volvo Vonnegut Vorterix ' +
  'Vowles Vox Voyager Vucetich Vueling Vuitton Vulcan Vulcano Vuoto Wade Wafa Wahlberg Wake Wal Wald Waldemar Walden ' +
  'Waldo Waldorf Wales Walgreens Walker Walkman Wall Wallace Waller Wallis Walmart Walt Walters Walton Walz Wanda Ward ' +
  'Ware Warhol Warma Warner Warren Warwick Wash Watergate Waterloo Waters Watkins Watson Watt Watts Wave Wayne Waze ' +
  'Weaver Webb Webster Weddell Wednesday Weeks Weill Weinberg Weinstein Weizmann Welch Weller Welles Wellington Wells ' +
  'Welsh Wembanyama Wembley Wendell Wenders Wendy Weretilneck Werthein Wesley West Westinghouse Westminster Weston ' +
  'Wharton Whatsapp WhatsApp Whedon Wheeler Whirlpool Whitaker White Whitman Whitney Whittier Wichita Wiesenthal Wiggins ' +
  'Wii Wikileaks WikiLeaks Wikipedia Wilberforce Wilbur Wilcox Wilde Wilder Wiles Wiley Wilfred Wilfredo Wilhelm ' +
  'Wilkerson Wilkes Wilkins Wilkinson Will Willa William Williamson Willie Willis Willy Wilma Wilmer Wilmington Wilmore ' +
  'Wilton Wimbledon Winchester Windows Windsor Winfrey Winnie Winnipeg Winslet Winston Wirtz Wisconsin Wise Wiseman Witt ' +
  'Wittgenstein Witwatersrand Wizink WiZink Wojtyla Wolf Wolfe Wolff Wolfgang Wollstonecraft Wolverhampton Wolverine ' +
  'Wonder Wong Wood Woodland Woodley Woodrow Woods Woodstock Woodward Woody Woolf Worcester Word Wordpress WordPress ' +
  'Wordsworth Worms Wozniak Wrangler Wren Wrestlemania WrestleMania Wright Wuhan Wyatt Wyoming Xabi Xalapa Xavi Xavier ' +
  'Xbox Xeral Xerox Xian Xiaomi Xiaoping Ximenes Ximo Xinhua Xinjiang Xinzo Xipolitakis Xochimilco Xóchitl Xolos Xperia ' +
  'Xul Xunta Xustiza Yacanto Yacobitti Yacyretá Yael Yaguajay Yahoo Yahvé Yahveh Yahya Yailin Yala Yale Yalta Yamaha ' +
  'Yamal Yamandú Yan Yankee Yape Yapeyú Yaracuy Yaris Yasky Yasuní Yatra Yauco Yauhar Yeager Yeison Yellowstone Yeltsin ' +
  'Yemen Yeol Yeri Yesenia Yildiz Yiwu Yoav Yoda Yogurísimo Yohana Yoko Yokohama Yoma Yong Yoon Yorio York Yorkshire ' +
  'Yoruba Young Youtube YouTube Ypsilon Yuan Yucatán Yugoslavia Yuki Yulia Yuma Yungas Yunis Yunnan Yunus Yuri Yuste ' +
  'Yuyito Yván Yves Yvette Yvonne Zabaleta Zacatecas Zach Zachary Zack Zaffaroni Zago Zagreb Zaida Zaire Zajárova ' +
  'Zaldívar Zambada Zambia Zamboni Zambrano Zane Zanella Zannini Zanón Zapiola Zapla Zaplana Zapopan Zaporiyia Zappa Zara ' +
  'Zarathustra Zaratustra Zavala Zavaleta Zayn Zealand Zeballos Zedong Zeffirelli Zegarra Zelanda Zelaya Zelda Zeledón ' +
  'Zelenski Zelensky Zelenskyy Zendaya Zeno Zenón Zeo Zepeda Zermeño Zerpa Zeus Zhao Zhejiang Zheng Zhou Zidane Ziegler ' +
  'Zielinski Ziggy Zihuatanejo Zika Ziliotto Zimbabwe Zimmerman Zion Zola Zonaprop Zonda Zubeldía Zuccardi Zúccaro ' +
  'Zuckerberg Zuculini Zuleta Zulia Zulma Zuluaga Zunino Zúrich Zverev'
).trim().split(' ');

// Palabras comunes: valen en minúscula y con mayúscula inicial.
export const COMUNES = (
  'abarcativa abarcativas abstract abstracts accionante accionantes achuras acreencias actora actoras acuícola acuícolas ' +
  'adenda adendas adscripta adscripto adscriptos adultez aeroclub aeroclubes aerocomercial aerocomerciales aeroparque ' +
  'affaire afrodescendiente afrodescendientes afteroffice agra agregador agro agroecología agroecológica agroecológicas ' +
  'agroexportador agroexportadores agronegocio agronegocios agroquímicos agrotóxicos aikido airbags ají ajíes albiazul ' +
  'albiazules albiceleste albicelestes albinegra albinegras albinegro albinegros albirroja albirrojas albirrojo ' +
  'albirrojos albiverde albiverdes alfabetizadores alteridad amateur amateurismo amateurs amenidades amicus amiotrófica ' +
  'analizante angioplastia angioplastias antebaño anteúltima anteúltimo antidoping antiedad aparatología aportantes ' +
  'apostador apostadores app apps apruébase archienemiga archienemigo archienemigos archívese arcoíris arepa arepas ' +
  'argentinidad aromaterapia arribos arvejas asequibilidad asociativismo atópica atópicas atrapante atrapantes ' +
  'audiolibros auriazul auriazules aurinegra aurinegras aurinegro aurinegros auspiciantes autódromo autódromos autogol ' +
  'autopartista autopartistas ayatolá ayatolás azuleña azuleño azuleños azulgrana azulgranas bachata bachatas backstage ' +
  'backup backups bacon bádminton bagel bagels bahiense bahienses bajante bajantes bajonear balacera balaceras baleada ' +
  'baleadas baleado baleados balearon ballotage bandeña bandeño bandeños banderazo banderazos banner banners banquina ' +
  'banquinas barcelonista barcelonistas barilochense barilochenses barman barmans barrabrava barrabravas basket básquet ' +
  'básquetbol basquetbolista basquetbolistas basural basurales batazo batazos beatle beatles belarusa belarusas belaruso ' +
  'belarusos benchmarking bicameral bicampeonato bicicleteada bicicleteadas bife bifes bijouterie binacional binacionales ' +
  'biogás bipolaridad bitcoin bitcóin bitcoines bitcoins biturbo blanquiazul blanquiazules blaugrana blaugranas ' +
  'blockchain blog blogger bloggers blogósfera blogs bloguera blogueras bloguero blogueros bluetooth bogotanos bolonqui ' +
  'boludeces boludez bondiola bonistas boquense boquenses boricua boricuas boulevard boxeadora boxeadoras brainstorming ' +
  'brasilera brasileras brasilero brasileros broker brokers bronquiolitis brownie brownies brunch bucodental bucodentales ' +
  'bueh buffet buffets bullying burnout cacerolazo cacerolazos caceroleros cacharienses cachetazo cachetazos cadista ' +
  'cadistas calefón cambiaria cambiarias cambiario cambiarios camporista camporistas canarinha candombe candombes ' +
  'canterano canteranos cañadense cañadenses cañadón capot carajo carajos caratulada caratulado caratulados carbohidratos ' +
  'cardamomo cardiopulmonar cardiorrespiratoria cardiorrespiratorias cardiorrespiratorio cardiorrespiratorios carenciados ' +
  'carísima carísimas carísimo carísimos carlospacense carlospacenses carnet carnets carrilero carrileros cartelería cash ' +
  'casting castings castrista castristas catamarqueña catamarqueñas catamarqueño catamarqueños catarí cataríes catering ' +
  'catrinas cautivante cautivantes cazafantasmas ceiba ceibas ceibo ceibos celiaquía centrodelantero centroderecha ' +
  'centroizquierda cerealeras cerebrovascular cerebrovasculares ceviche ceviches chacarera chacareras chacarero ' +
  'chacareros chacra chacras chakra chakras chamamé chamamecera chamameceras chamamecero chamameceros champagne ' +
  'champagnes chamuyero chance chances chancha chanchas changarín changarines chango changos chaqueña chaqueñas chaqueño ' +
  'chaqueños chascomunense chat chatbot chatbots chats chau checkin checkout cheddar cheesecake chihuahuense ' +
  'chihuahuenses chií chiíes chiita chiitas chikungunya chimichurri chinchulines chingolo chingolos chipa chipá chipás ' +
  'chipset chipsets chocolatada choreo chori choripán choripanes choris chubutense chubutenses chueca chueco chusmerío ' +
  'cibaeñas ciber ciclovía ciclovías cielorraso cielorrasos cimbronazo citrícola citrícolas clado clados clientelar ' +
  'clientelares clips cloacal cloacales clúster clústeres cocktail cocktails coctelería coctelerías coiffeur coima coimas ' +
  'cojones colimense colimenses collage collages colonialista colonialistas colorrectal colorrectales combi combis ' +
  'comechingones comercializadora comercializadoras comicio cómics commodities commodity comodato comodatos comodorense ' +
  'comodorenses compa compactadores compas computarizada computarizadas computarizado computarizados concursal condice ' +
  'conductual conductuales confeti confiabilidad congresales congresuales connacionales conscripto conscriptos ' +
  'conseguidor consorcista consorcistas contáctenos contáctese contracara contralor contralora contralores contraloría ' +
  'contratapa contravencional contravencionales conurbada conurbana conurbano conurbanos convectivos conversatorio ' +
  'conversatorios convulsa convulsas cookies cool copera copero coperos cordillerana cordilleranas cordobazo coronavirus ' +
  'corralón corralones corsódromo cortisol cosmovisión cosplay cotizantes countrie countries country countrys coupé ' +
  'coupés covid coworking crack cracks craneoencefálico creatina criminalística criminalísticas criminis cripto ' +
  'criptoactivos criptomoneda criptomonedas criptos cristinismo cristinista cristinistas crocante crocantes crochet ' +
  'crossfit crossover crossovers crowdfunding cruceristas cuádriceps cuatriciclo cuatriciclos cubrebocas cueca cuecas ' +
  'cuentacuentos culé culés cultores cumbia cumbias cumpa cumpas cupcake cupcakes cuponera cuponeras cúrcuma currícula ' +
  'currículas curriculum curriculums curry cursantes curtiembre curtiembres curul curules cuyana cuyanas cuyano cuyanos ' +
  'decembrina decembrinas default defaults déficits delincuencial delincuenciales delivery deliverys depiladora ' +
  'depiladoras derechazo derechazos derechohabientes desequilibrante desequilibrantes desfibrilador desfibriladores ' +
  'desgastante desopilante desopilantes destituyente destituyentes detox dicasterio dicasterios diferendo diferendos ' +
  'dirigencia dirigencial dirigenciales dirigencias display displays disruptiva disruptivas disruptivo disruptivos ' +
  'distópica distópico distrital distritales dixit docuserie doja dojo dojos dominial domótica donut donuts dopamina ' +
  'doping dramaturga dramaturgas dron drones duatlón ducto ductos duhaldismo dumping ebook ebooks ecommerce ecumenismo ' +
  'efedrina ejem ejidatarios elastano eldense eleccionaria eleccionario eleccionarios electromovilidad email emails ' +
  'emecista emecistas emoji emojis empatía empatías empleabilidad endorfinas equinoterapia esequiba espirituana ' +
  'espirituano espirituanos esports espumante espumantes esquinero esquineros establishment estacionalidad estadunidense ' +
  'estadunidenses estatinas estuarial estuariales etaria etarias etario etarios eucaliptus euríbor eurozona euskera ' +
  'evangelismo evista evistas eximición exjefa exjefe exoplanetas experticia expo expos extractivas extrusión facie facta ' +
  'facto factoring fainá fake fakes falafel faltante faltantes fanaticada fandom fandoms fans fashion feed feedback ' +
  'feedbacks feeds femicidio femicidios feminicidio feminicidios fentanilo fernet fibromialgia fierro fierros fintech ' +
  'fitness fitosanitarios fixture flavonoides folclor fólico folk folklore folklórica folklóricas folklórico folklóricos ' +
  'folletería follower followers fonavistas formoseña formoseñas formoseño formoseños fórum foul fouls fracking freezer ' +
  'freezers frenteamplista frenteamplistas frentista frentistas friki frikis frutícola frutícolas fugazza fugazzeta ' +
  'fujimorismo fundante fundantes funebrero funebreros funge fungió funk futsal gamer gamers gaming garage garages garca ' +
  'garcas gasoducto gasoductos gasolera gasoleras gasolero gasoleros gays gazatí gazatíes generis gestacional ' +
  'gestacionales gigabyte gigabytes gigavatios gilada giladas glamorosa glamorosas glifosato glucémico glucémicos ' +
  'gobernanza golazo golazos golero goleros golpismo golpiza golpizas gomería goyana goyano goyanos grafiti grafitis ' +
  'granallado grandísima grandísimas grandísimo grandísimos grandote grandotes grooming guagua guaguas guardaparques ' +
  'gubernatura gubernaturas guion gurí gurús gym habeas hábeas habitacional habitacionales hábitats hacker hackers hall ' +
  'halls handball hándicap hándicaps haras hashtag hashtags hatchback hatchbacks hemodinamia hemoterapia hialurónico ' +
  'hidalguense hidalguenses hidrocarburífera hidrocarburíferas hidrovía hipersónica hipersónico hipersónicos hipoacusia ' +
  'hipoacúsicos hit hits hobbies hobby hobbys hoc holdout holdouts holística holísticas holístico holísticos ' +
  'hollywoodense hollywoodenses homa homo homofobia honorem hortícola hortícolas hostel hostels hosting hotelería hummus ' +
  'hutíes ibuprofeno ícono íconos identitaria identitarias identitario identitarios ilusionante impagas implementos ' +
  'implicancia implicancias impuestazo impuestazos indie indies indoor inequidad inequidades inescrupulosos infa infanto ' +
  'info infoentretenimiento ingresantes inmersiva inmersivas inmersivo inmersivos inquilinato inquilinatos inspectoría ' +
  'institucionalidad insumos integralidad interculturalidad interinato interinatos interoperabilidad interviniente ' +
  'intervinientes intra investigativa investigativas investigativo investigativos irremplazable irremplazables irrespeto ' +
  'irrestricta irrestricto isquiotibial isquiotibiales ítems izamiento jaja jajaja jajajaja jajajajaja jamaiquina ' +
  'jamaiquino jamaiquinos jean jeans jeje jejeje jejejeje jermu jogging jonrón jonrones juarenses judoca judocas ' +
  'jugabilidad jujeña jujeñas jujeño jujeños juninense juninenses jurisprudencial jurisprudenciales karting kartings ' +
  'kartódromo kayak kayaks kebab kebabs kelpers keniana kenianas keniano kenianos ketamina ketchup kibutz kilombo ' +
  'kilombos kiosko kioskos kits knockout knockouts lacaniana laparoscópica lapicera lapiceras laptop laptops larense ' +
  'larenses lavandina lavarropas lawfare leasing leggings lehendakari licitatorio licitatorios lideresa lideresas like ' +
  'likes link links linqueño linqueños litigiosidad living livings lobby lobbys locador locadores localía localías loft ' +
  'logo lomense lomenses looks loteo loteos lubricentro lubricentros luca lucas ludoteca ludotecas lunch madridista ' +
  'madridistas madurismo maicera mailing malambo malbec malbecs maleva malevo malevos mall malls malviviente malvivientes ' +
  'malware malwares mami mamis mamografía mamografías manacorí management maniobrabilidad marplatense marplatenses ' +
  'masajeador masividad massismo massista massistas medallero mediapunta mediapuntas medioambiente mediocampo mediocentro ' +
  'megabyte melatonina mellitus membresía membresías meme memes mentalista mentalistas mercedinos merchandising ' +
  'meritocracia mersa metadatos metalmecánica metalmecánicas metalmecánico metanfetamina metanfetaminas metaverso metegol ' +
  'metegoles metrodelegados mexiquense mexiquenses michoacana michoacanas microbioma microbiomas microbiota microcine ' +
  'milanga milangas mili milrayitas mindfulness mini minis mix mmm modus monitoreos monoblock monoblocks monoparentales ' +
  'monopólica monopólicas monopólico monopólicos monóxido morbimortalidad morcipán morenista morenistas morfi mortem ' +
  'motivacional motivacionales motochorros motoniveladora motoniveladoras motorhome motorhomes motorsport motorsports ' +
  'mototaxi mototaxis motovehículos motricidad mouse movilizador movilizadores muffin muffins multifacética ' +
  'multifacéticas multifacético muni municipalidades mutual mutuales naftera nafteras naftero nafteros náhuatl nano nanos ' +
  'narco narcomenudeo narcos navidades neandertales neonazi netbooks networking neuquina neuquinas neuquino neuquinos ' +
  'neuropsicología neuropsiquiátricas neuropsiquiátrico neuropsiquiátricos newsletter newsletters nocaut nocauts ' +
  'nochevieja nomás normatividad nororiental notebook notebooks notera notero nótese nuclea nucleadas nucleados nuclean ' +
  'nuevejuliense nuevejulienses nugget nuggets nylon ñata ñoquis oaxaqueña oaxaqueñas oaxaqueño oaxaqueños obstructiva ' +
  'occisa oenegé oenegés offline offside okupa okupación okupas ombúes online operandi operandis oralidad organizacional ' +
  'organizacionales orsai ortiva osito otaku otakus ourensana ourensanas ourensano ourensanos outlet outlets outsourcing ' +
  'overbooking ovnis oxidativo oxitocina paceña paceñas paceño paceños packaging paddle pádel paisa paisas panista ' +
  'panistas panqueques pantallazo pantallazos paper papers papi papis paradojal paradojales paragolpes paralímpica ' +
  'paralímpicas paralímpico paralímpicos paranaense paranaenses parapente parapentes parking parkings parqueo parqueos ' +
  'parrillera parrillero parrilleros partidazo partidazos password passwords patrocinante patrocinantes paulista ' +
  'paulistas pavote pavotes payador payadores peculado pedacito pedacitos pedanía pedanías pejerrey pejerreyes pejotismo ' +
  'peli pelis pelotudeces pelotudez pélvica pélvico pélvicos pendeja pendrive pendrives performance performances ' +
  'permacultura peros perredistas peticionante peticionantes phishing pichichi pickup pickups picnic picnics piedrazos ' +
  'pija pilarense pilarenses pilcha pilchas pinot pitazo pitazos pitcheo pitcheos pixel pixeles pixels pizarrón planteos ' +
  'plantines playlist playlists playoff playoffs plazca plugin plugins plurianual plurianuales plurinominal ' +
  'plurinominales poblacional poblacionales pochoclo pochoclos podcast pódcast podcasts pódcasts póker policarbonato ' +
  'policlínico policlínicos polifenoles polimodal polinizadores polipropileno porcelanato porcelanatos portacontenedores ' +
  'portfolio portfolios positividad posteos posteriori pósters posts potosina potosinas potosino potosinos practicidad ' +
  'predial predictiva predictivo predictivos premium prepa prepaga prepago prepas prescripta prescriptas prescripto ' +
  'prescriptos presi presupuestal prevalente prevalentes previsional priista priistas proactiva proactivas proactivo ' +
  'proactivos probióticos procesadora procesadoras profesionistas progesterona progre progres progresividad progress ' +
  'prohibirá promo promos propalestinos protagónica protagónico protagónicos provisoria provisoriamente provisorias ' +
  'provoleta pseudónimo pseudónimos psicofármacos psicomotricidad psicosocial psicosociales pub pubs pugilista pugilistas ' +
  'pulsional pulsionales puntana puntanas puntano qatarí qataríes qualy qualys quemera quemero quemeros quilombera ' +
  'quilombero quilomberos quinchos quini racinguista racinguistas rafting ramen ranking rankings rap rapera rapero ' +
  'raperos rati rating ratings ratis razonabilidad reality realitys recicladores récords recuperatorio recuperatorios ' +
  'redituable redituables réferi réferis reformismo refuncionalización reggae reggaeton reggaetón reguetón reguetonero ' +
  'reguetoneros regulatoria regulatorias regulatorio regulatorios reiki relevista relevistas remake remakes remis remix ' +
  'remixes reposera reposeras reset resiliencia resiliente resilientes resort resorts respaldatoria restaurant ' +
  'restaurants restyling restylings retail retinol ricota riesgosa riesgosas riesgoso riesgosos riocuartense ' +
  'riocuartenses riograndenses rionegrina rionegrinas rionegrino rionegrinos riquísima riquísimas riquísimo riquísimos ' +
  'riverplatense riverplatenses rockera rockeras rockero rockeros rodrigazo rojiblanca rojiblancas rojiblanco rojiblancos ' +
  'rojinegra rojinegras rojinegro rojinegros rollers rosedal rotaria rotarias rotario rotarios round rounds router ' +
  'routers royalty rúcula rugbiers running ruralidad sanchismo sanchista sanchistas sandwich sandwiches sándwiches ' +
  'sandwichs sanfrancisqueña sanfrancisqueño sanfrancisqueños sanguche sánguche sanguches sánguches sanguchito ' +
  'sanguchitos sanjustino santacruceña santacruceñas santacruceño santacruceños santafesina santafesinas santafesino ' +
  'santafesinos satelital satelitales sativa saudita sauditas sauvignon scaloneta scanner sciolismo scooter scooters ' +
  'score scores script scripts secarropas seccional sedán selfie selfies semaglutida semipiso sensei señalética ' +
  'señaléticas serenazgo serotipo serotipos serotonina sérum sérums setentista setentistas setlist shabat share shares ' +
  'shopping shoppings short shorts show showroom showrooms shows sicariato sicariatos sinaloense sinaloenses ' +
  'sindicalización sindicalizados sitcom sitcoms situ skate slam slams slogan slogans smartphone smartphones snack snacks ' +
  'snowboard socialité socioeconómica socioeconómicas socioeconómico socioeconómicos softbol sojera sojeras sojero ' +
  'sojeros sommier sommiers sostenibilidad soul souls souvenirs soya spa spam sparring spas spinning spoiler spoilers ' +
  'spray sprays spread spreads staff standard standards stands startup startups statu status sticker stickers stock ' +
  'stocks stream streaming streamings streams stress suarense suarenses subzona sumatoria summa super superluna ' +
  'supermercadistas suscripta suscriptas suscripto suscriptos sushi sustentabilidad swap sweater sweaters syrah ' +
  'tablaturas tablet tablets tabúes tachirense tachirenses taekwondo taiwanés taiwanesa taiwanesas tamaulipeca ' +
  'tamaulipecas tamaulipeco tamaulipecos tana tandilense tandilenses tano tanos tapatía tapatías tapatío tapatíos target ' +
  'targets tarifaria tarifarias tarifario tarifarios tarifazo tarifazos team teams teaser teasers tecno tedeum tehuelche ' +
  'tehuelches teletón televisora televisoras termotanque termotanques terracería tests tevé thriller thrillers tica ticas ' +
  'ticket tickets tico ticos tiktoker tiktokers tips tiquete tiquetes tlaxcalteca tlaxcaltecas tofu toilette toilettes ' +
  'tomógrafo tomógrafos top tops torque tortafrita tortafritas tours tractocamión trader traders trading tragamonedas ' +
  'trailer trailers tranqui tranquis transitabilidad transpirabilidad transversalidad tratativas trekking trekkings ' +
  'triatlón tricampeonato triglicéridos tríplex trumpista trumpistas tsunami tsunamis tuit tuiteros tuits tumbera ' +
  'tumberas tumbero tutorial tutoriales tutorials uruguayense uruguayenses usina usinas vacunatorio vacunatorios ' +
  'valencianista valencianistas vallecaucana vallecaucano vallenata vallenatas vallenato vallenatos vapeadores ' +
  'vaquillonas varieté vecinalista vecinalistas veedor veedores vegana veganas vegano veganos velatoria velatorias ' +
  'veracruzana veracruzanas veracruzano veracruzanos verdiblanca verdiblanco verdiblancos versus vicejefa vicejefe video ' +
  'videos villamariense villamarienses villense villenses villera villero villeros vincha vinchas vinchucas vinotinto ' +
  'vintage violatoria violatorias violatorio violatorios vip vips vitae vocera voceras volcadura vóley vuelacercas wacho ' +
  'walkie waterpolo webinar webinars webs wellness western westerns wichí wichís widget widgets wifi workshop workshops ' +
  'xeneize xeneizes yaguareté yaguaretés yapa yihad yihadista yihadistas yuca yucateca yucatecas yucateco yucatecos yuta ' +
  'yuya yuyo yuyos zamba zambas zapping zaragocista zaragocistas zombi zombies zombis zorzal zorzales zurdazo'
).trim().split(' ');

// Siglas: solo en mayúsculas (ver siglas.ts).
export const SIGLAS_EXTRA = (
  'AAG AAP AAT ABC ABL ABSA ACB ACC ACNUR ACTC ACUMAR ACV ADEFA ADIF ADN ADSL AEA AEC AEMET AEMPS AESAN AEW AFD AFI AFIP ' +
  'AFJP AFP AFSCA AGMER AGN AGP AIC AICA AICM AIE AIFA AIREF AMBA AMC AMET AMG AMLO AMM AMOLED AMPA ANAC ANCAP ANFAC ' +
  'ANMAT ANP ANSES ANSV ANTEL APEC APIBA APK APLA APM APN APRA APU ARBA ARESEP ARI ARN ARP ARSAT ASF ASG ATACMS ATC ATL ' +
  'ATP ATR ATSA AUH AWS BAC BAE BAFICI BAFTA BBC BBM BBVA BCB BCCR BCE BCIE BCN BCR BCRA BCV BJP BMV BMW BMX BNA BNDES ' +
  'BNG BOE BPA BRICS BSP BTC BTS BUAP BYD CABA CABB CADE CAF CAFESG CAMMESA CARICOM CBA CBP CBS CBSAS CBT CBU CCA CCAA ' +
  'CCC CCE CCEC CCL CCOO CCR CCSS CCT CDA CDC CDE CDI CDM CDMX CDP CDR CDU CEAMSE CEC CECOPI CEE CEF CEI CEIP CELAC CELS ' +
  'CEN CENACE CENS CENTCOM CEO CEOE CEP CEPAL CEPC CEPYME CERN CET CEU CEV CFE CFI CFK CFR CGE CGPJ CGR CGT CHJ CIA CIADI ' +
  'CICPC CICU CIDH CIJ CILSA CIN CIU CJF CJNG CLACSO CMB CME CMF CMLL CMS CNA CNBC CNC CNDH CNE CNEA CNES CNI CNMV CNN ' +
  'CNRT CNT CNTE CNV COA COAG COE COFECE COFECYT COFEPRIS COI COMFER CONADEP CONADI CONADU CONAE CONAF CONAFOR CONASSIF ' +
  'CONEAU CONICET CONU CORFO COV COVID CPAC CPC CPE CPI CPN CPP CQC CRA CRE CRM CSD CSI CSIC CSIF CSJ CSJN CTA CTC CTERA ' +
  'CTI CTM CTO CTV CUA CUIL CUIT CURP CVT DAIA DANA DAU DDHH DDI DDJJ DEA DEIF DGA DGCIM DGE DGI DGR DGT DHL DIF DIY DLC ' +
  'DMA DNCD DNI DNS DNU DOF DPA DPEC DSG DSM DSP DVD EBITDA EEA EEI EEUU EGB ELN EMC EMEA ENARSA ENRE EOI EPE EPEC EPOC ' +
  'EPS ERC ERP ERSEP ESET ESG ESMA ESPN ETA ETAG ETF EZLN FAA FAC FACUA FADEA FADU FAE FANB FAO FAP FARC FAU FBC FBF FBI ' +
  'FCA FCE FCS FDA FDI FEDEA FEF FELCC FEMA FFAA FGE FGJEM FGR FIBA FIFA FINUL FIP FISAC FLACSO FMI FMLN FMT FOA FONAVI ' +
  'FONID FPCYS FPF FPS FPV FRBA FSB FSSPX FTSE FUBA GAC GAFI GBA GCBA GEBA GEI GLP GLS GMT GNB GNC GNL GPL GPS GPT GPU ' +
  'GRU GTA GTI GTX GWH HAARP HBO HCD HDI HDL HDMI HDP HDR HIV HPA HRW HSBC HTC HTML IAE IAG IAPV IARAF IATA IBI IBM ICA ' +
  'ICBC ICO ICP ICT IDC IDF IDH IEE IEM IERAL IES IETAM IFE IGJ IGN IGP III IKA IMA IMAX IMC IMEI IMM IMN IMSS IMV INACIF ' +
  'INADI INAH INAI INCAA INCUCAI INDAP INDEC INDOMET INE INEC INEGI INIA INM INPE INTA INTEC INTRANT INVAP INYM IOMA IOT ' +
  'IPC IPCC IPEM IPL IPN IPREM IPS IPV IRAM IRPF ISFD ISI ISO ISR ISSN ISSSTE ITF ITT ITU ITV IUNA IVA IVC IVM JCE JCL ' +
  'JJOO JMJ JNE KLM KPMG KTM KVA LBV LCD LCT LDL LGBT LGBTI LGBTIQ LGBTQ LGTB LGTBI LGTBIQ LIDOM LLC LLM LNB LPF LPO LSO ' +
  'LTE LVBP MATBA MBPS MCM MDP MEF MEM MEP MGA MLB MLM MLS MMA MNBA MOPT MPF MPN MSC MSF MSI MSN MSNM MSP MTB MTC MTV ' +
  'MUAA MVA MVP MWC MWH MXN NBA NBC NEA NEC NFC NFL NFP NHC NHK NJPW NNA NOA NOAA NPU NSA NYT OAC OCDE OCU ODESUR OEA OEI ' +
  'OIEA OIJ OIM OIT OMC OMIC OMM OMS OMT ONAMET ONCCA ONG ONGS ONP ONU OPC OPDS OPEP OPI ORT OSDE OTAN OVP PAE PAMI PBA ' +
  'PBI PBSAS PCC PCCH PCE PCI PCM PCR PDA PDF PDI PDVSA PFA PGA PGE PGJE PGR PHP PIB PIL PJE PJF PKK PLC PLD PLN PLP PMA ' +
  'PMI PNA PNB PNC PNL PNP PNUD PNV PPC PPCV PPDEG PPE PPP PPT PPV PRD PRI PRM PSA PSC PSDEG PSE PSG PSOE PSOL PSP PSPV ' +
  'PSV PUCMM PUSC PVC PVEM RAI RCN RCP RDC RFEF RGB RHV RIGI RNE ROFEX RPG RPM RPP RRHH RSA RSE RSF RSS RSU RTA RTP RTVE ' +
  'RTX SADAIC SADOP SAE SAF SAI SAPEM SAR SAREB SBASE SBU SCA SCJN SDE SEBIN SEC SECHEEP SEDENA SEDRONAR SEGOB SEMARNAT ' +
  'SENASA SENIAT SEPI SERGAS SERVEL SGAE SGS SHCP SICT SIGEN SII SIU SMA SMATA SMI SMN SMS SMVM SNTE SPC SPP SRE SRI SRL ' +
  'SRT SSC SSD SSI SSL SSN SSP SSPC SSPE STC STF STJ SUGEF SUTEBA SUTERH SUV TCA TCL TCP TDA TDAH TDF TDI TDT TEDH TEPJF ' +
  'TFSI TFT TGD TGN TIC TICS TIPNIS TMB TMZ TNA TPM TPS TPV TSE TSI TSJ TSJM TSXG TUDN TVE TVN UAA UACJ UADE UADER UAI ' +
  'UAM UANL UAP UASD UAT UATRE UBA UCAM UCES UCI UCM UCO UCR UCV UDA UDAI UDEC UDELAR UEFA UEPC UFC UFI UFPA UGEL UGT UIA ' +
  'UIC UICN UIF UIT ULE UME UNAFUT UNAM UNC UNCO UNDAV UNESCO UNICEF UNICEN UNJU UNL UNLP UNLPAM UNLU UNMDP UNNE UNNOBA ' +
  'UNPA UNQ UNR UNRN UNRWA UNSA UNSAM UNSJ UNT UOC UOCRA UOM UPCN UPL UPM UPV URSS USAID USAL USB USC USCIS USD USDA USGS ' +
  'UTC UTEP UTN UXP VHS VIH VII VIII VIP VPH VPN VRS VTC VTV WNBA WRC WTA WTCC WTI WWDC WWE WWF XII XIII XIV XIX XVI XVII ' +
  'XVIII XXI XXII XXIII XXIV XXV YHWH YPF YPFB ZBE ZEC'
).trim().split(' ');

// Verbos -ar: se conjugan en palabras-ar.ts.
export const VERBOS_EXTRA = (
  'basurear boludear bullear cajonear cancherear caretear cartonear chorear franelear garcar guglear likear loguear ' +
  'mensajear ortibar patotear pavear pelotudear piquetear setear spamear spoilear stalkear streamear timbear trolear ' +
  'verduguear wasapear'
).trim().split(' ');
