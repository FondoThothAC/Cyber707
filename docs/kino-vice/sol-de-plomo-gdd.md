# LORE & CAMPAÑA: SOL DE PLOMO (GTA: HERMOSILLO & KINO '54)

> **Documento de Diseño Narrativo (GDD)**
> **Género:** Acción / Mundo Abierto / Crimen Noir (Estilo GTA)
> **Época:** 1954 (Posguerra, boom agrícola y auge del contrabando fronterizo)
> **Escenario:** Hermosillo, La Costa Agrícola y Bahía de Kino, Sonora, México.
> **Estructura:** 53 Misiones totales (1 Tutorial + 5 Capítulos de 10 misiones + 1 Misión Intermedia + 1 Misión Final).

---

## 1. CONTEXTO HISTÓRICO Y AMBIENTACIÓN

Es el verano de **1954**. Hermosillo arde bajo un sol de 45 grados y vive una transformación brutal. La recién inaugurada **Presa Abelardo L. Rodríguez** ha desatado el "Milagro del Desierto": los campos de algodón y trigo de la Costa de Hermosillo están creando millonarios de la noche a la mañana. En las calles conviven carretas, Cadillacs cromados, sombreros de palma y trajes de lino blanco.

A 100 kilómetros al oeste, **Bahía de Kino** es un paraíso indómito de pescadores de tiburón, contrabandistas y turistas adinerados que bajan desde Arizona buscando lo que en Estados Unidos está prohibido: apuestas, licor sin impuestos y tierras baratas frente al Mar de Cortés.

### La Red de Conexión (Ciudad ↔ Playa)

En esta versión ficcionada de Sonora, dos arterias vitales unen el desierto con el mar y son el corazón de la jugabilidad:

1. **La Carretera 100 (La Recta del Diablo):** Una cinta de asfalto recién tirada y tramos de terracería que cruza los campos agrícolas de la Costa (Poblado Miguel Alemán / Calle 12). Escenario de persecuciones a alta velocidad, retenes policiales y carreras clandestinas.
2. **El Ramal Costero del Pacífico (El Tren Salinero):** Una línea ferroviaria de carga y pasajeros que sale desde la **Estación Central de Hermosillo**, cruza las haciendas algodoneras y termina en el **Muelle Ferroviario de Kino Viejo**. Transporta algodón, sal, pescado refrigerado y —en vagones sellados— armas, dinero y contrabando.

---

## 2. MAPA Y ZONAS PRINCIPALES

- **Hermosillo Centro:** Catedral de la Asunción, Palacio de Gobierno, Parque Madero, Cine Sonora y el Hotel San Alberto (centro de reuniones de la élite corrupta).
- **Cerro de la Campana y Barrios Bajos:** Callejones empinados, cantinas de mala muerte, talleres clandestinos y escondites de pandillas locales.
- **La Presa y Villa de Seris:** Zona periférica con huertas, molinos, la cortina de la presa y accesos a los rieles del norte.
- **La Costa Agrícola (Corredor Carretero/Ferroviario):** Planicies infinitas de algodón, pistas de aterrizaje de tierra para avionetas fumigadoras, bodegas y la Estación Intermedia de la Calle 12.
- **Bahía de Kino (Kino Viejo y Kino Nuevo):** El muelle pesquero, la terminal del tren, cantinas frente a la playa, embarcaderos clandestinos y los primeros bungalows de lujo construidos por inversionistas estadounidenses.
- **Estero Santa Cruz e Isla del Tiburón (Zona Fronteriza):** Aguas peligrosas ideales para entregas en lancha y escondites fuera del radar policial.

---

## 3. PERSONAJES PRINCIPALES Y FACCIONES

### Protagonista

- **Mateo "El Rielero" Valenzuela (29 años):** Exmecánico ferroviario y veterano de guerra. Regresa a Hermosillo tras la misteriosa muerte de su hermano menor, Julián, quien trabajaba cargando cajas en el Tren Salinero. Empieza cobrando favores para pagar deudas, pero termina escalando en el bajo mundo sonorense.

### Aliados

- **Don Chema "El Aceitoso":** Dueño de un taller mecánico en las faldas del Cerro de la Campana y antiguo mentor de Mateo.
- **Elena Ríos:** Periodista del diario local *El Sol del Desierto* y cantante ocasional en el cabaret del Hotel San Alberto. Investiga la corrupción detrás del agua de la presa.
- **Paco "El Jaibo":** Pescador joven de Kino Viejo, conocedor de todas las brechas de la costa y experto en lanchas rápidas.

### Antagonistas y Facciones

1. **Los Barones del Algodón (Líder: Don Aurelio Monteverde):** Oligarquía agrícola que controla el agua, los bancos y las pistas de aterrizaje en la Costa.
2. **El Sindicato del Muelle (Líder: Capitán "Tiburón" Salcido):** Contrabandistas marítimos que controlan Kino Viejo y el cargamento del tren hacia el mar.
3. **La Corporación (Líder: Comandante Rómulo Garza):** Policía estatal corrupta que cobra piso en Hermosillo y vigila la Carretera 100.
4. **El Sindicato de Arizona (Líder: Vince "El Gringo" Vance):** Mafiosos de Tucson y Phoenix que quieren convertir Kino Nuevo en una "Las Vegas mexicana" lavando dinero mediante casinos ilegales.

---

## 5. ESPECIFICACIONES TÉCNICAS Y DE DISEÑO

### Mecánicas clave

**Sistema de transporte dual (carretera + tren)**
- El jugador conduce libremente por la Carretera 100 (tráfico de los 50, patrullas y eventos aleatorios).
- El **Tren Salinero** circula en tiempo real en bucle continuo (Hermosillo ↔ Estación Calle 12 ↔ Muelle Kino). El jugador puede viajar como pasajero, robar la locomotora o saltar a los vagones desde un vehículo en marcha.
- Estado en el motor: la línea ferroviaria y el tren en movimiento ya existen en el mundo Kino (`kinoTransports3D.ts`); viajar como pasajero y saltar entre vagones queda pendiente.

**Sistema de nivel de búsqueda (estrellas / "calor")**
- 1–2 estrellas: Policía Municipal (patrullas Ford 1953, revólveres).
- 3–4 estrellas: Policía Estatal de Garza (bloqueos en carretera, escopetas, metralletas).
- 5 estrellas: Fuerza Federal / Mercenarios del Sindicato (camiones blindados y avionetas).
- Estado en el motor: `WantedLevel` ya soporta 0–5 estrellas, con más patrullas activas por nivel y bloqueos desde 3 estrellas. La escalada de facciones por nivel es contenido pendiente.

### Catálogo base de contenido (1954)

**Vehículos:** sedanes cromados (estilo Bel Air '54), pickups agrícolas (Chevy Apache), camiones de algodón, patrullas clásicas, pangas pesqueras, lanchas de madera, avionetas biplano/fumigadoras y la locomotora diésel-eléctrica del Pacífico.

**Armas:** navaja de muelle, bate de béisbol, revólver .38, escopeta recortada, rifle Winchester, subfusil Thompson (M1928), dinamita y bombas molotov.

**Estaciones de radio (ambientación):**
- *Radio Desierto AM:* norteño clásico, corridos sonorenses y polkas.
- *La Voz del Pacífico:* boleros, tríos y mambo.
- *KINO-FM (Señal de Arizona):* rockabilly temprano, swing y blues de los 50.
