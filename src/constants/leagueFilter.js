/**
 * League Filter Configuration
 * Defines which leagues and competitions to show in the app
 * 
 * Based on API-SPORTS league IDs
 * Reference: https://www.api-football.com/documentation-v3#tag/Leagues
 */

// Major European Leagues (Updated from API-Football)
export const MAJOR_EUROPEAN_LEAGUES = [
  39,   // Premier League (England)
  40,   // Championship (England)
  41,   // League One (England)
  42,   // League Two (England)
  43,   // National League (England)
  44,   // FA WSL (England)
  50,   // National League - North (England)
  51,   // National League - South (England)
  52,   // Non League Div One - Isthmian North (England)
  53,   // Non League Div One - Isthmian South Central (England)
  54,   // Non League Div One - Northern West (England)
  55,   // Non League Div One - Northern Midlands (England)
  56,   // Non League Div One - Southern South (England)
  57,   // Non League Div One - Isthmian South East (England)
  58,   // Non League Premier - Isthmian (England)
  59,   // Non League Premier - Northern (England)
  60,   // Non League Premier - Southern South (England)
  61,   // Ligue 1 (France)
  62,   // Ligue 2 (France)
  63,   // National 1 (France)
  64,   // Feminine Division 1 (France)
  67,   // National 2 - Group A (France)
  68,   // National 2 - Group B (France)
  69,   // National 2 - Group C (France)
  78,   // Bundesliga (Germany)
  79,   // 2. Bundesliga (Germany)
  80,   // 3. Liga (Germany)
  82,   // Frauen Bundesliga (Germany)
  83,   // Regionalliga - Bayern (Germany)
  84,   // Regionalliga - Nord (Germany)
  85,   // Regionalliga - Nordost (Germany)
  86,   // Regionalliga - SudWest (Germany)
  87,   // Regionalliga - West (Germany)
  88,   // Eredivisie (Netherlands)
  89,   // Eerste Divisie (Netherlands)
  91,   // Eredivisie Women (Netherlands)
  92,   // Derde Divisie - Saturday (Netherlands)
  93,   // Derde Divisie - Sunday (Netherlands)
  94,   // Primeira Liga (Portugal)
  95,   // Segunda Liga (Portugal)
  103,  // Eliteserien (Norway)
  104,  // 1. Division (Norway)
  106,  // Ekstraklasa (Poland)
  107,  // I Liga (Poland)
  109,  // II Liga - East (Poland)
  113,  // Allsvenskan (Sweden)
  114,  // Superettan (Sweden)
  119,  // Superliga (Denmark)
  120,  // 1. Division (Denmark)
  122,  // 2. Division (Denmark)
  124,  // Denmark Series - Group 1 (Denmark)
  125,  // Denmark Series - Group 2 (Denmark)
  126,  // Denmark Series - Group 3 (Denmark)
  127,  // Denmark Series - Group 4 (Denmark)
  135,  // Serie A (Italy)
  136,  // Serie B (Italy)
  138,  // Serie C - Girone A (Italy)
  139,  // Serie A Women (Italy)
  140,  // La Liga (Spain)
  141,  // Segunda División (Spain)
  142,  // Primera División Femenina (Spain)
  144,  // Jupiler Pro League (Belgium)
  145,  // Challenger Pro League (Belgium)
  146,  // Super League Women (Belgium)
  148,  // Second Amateur Division - ACFF (Belgium)
  149,  // Second Amateur Division - VFV A (Belgium)
  150,  // Second Amateur Division - VFV B (Belgium)
  172,  // First League (Bulgaria)
  173,  // Second League (Bulgaria)
  175,  // Third League - Northeast (Bulgaria)
  176,  // Third League - Northwest (Bulgaria)
  177,  // Third League - Southeast (Bulgaria)
  178,  // Third League - Southwest (Bulgaria)
  179,  // Premiership (Scotland)
  180,  // Championship (Scotland)
  183,  // League One (Scotland)
  184,  // League Two (Scotland)
  197,  // Super League 1 (Greece)
  203,  // Süper Lig (Turkey)
  204,  // 1. Lig (Turkey)
  205,  // 2. Lig (Turkey)
  207,  // Super League (Switzerland)
  208,  // Challenge League (Switzerland)
  210,  // HNL (Croatia)
  211,  // First NL (Croatia)
  213,  // Third NL - Istok (Croatia)
  214,  // Third NL - Jug (Croatia)
  215,  // Third NL - Sjever (Croatia)
  216,  // Third NL - Sredite (Croatia)
  217,  // Third NL - Zapad (Croatia)
  218,  // Bundesliga (Austria)
  219,  // 2. Liga (Austria)
  221,  // Regionalliga - Ost (Austria)
  222,  // Regionalliga - Mitte (Austria)
  223,  // Regionalliga - West (Austria)
  224,  // Landesliga - Burgenland (Austria)
  225,  // Landesliga - Karnten (Austria)
  226,  // Landesliga - Niederosterreich (Austria)
  227,  // Landesliga - Oberosterreich (Austria)
  228,  // Landesliga - Salzburg (Austria)
  229,  // Landesliga - Steiermark (Austria)
  230,  // Landesliga - Tirol (Austria)
  231,  // Landesliga - Vorarlbergliga (Austria)
  232,  // Landesliga - Wien (Austria)
  235,  // Premier League (Russia)
  236,  // First League (Russia)
  238,  // Youth Championship (Russia)
  240,  // Super Liga (Serbia)
  244,  // Veikkausliiga (Finland)
  245,  // Ykkönen (Finland)
  247,  // Kakkonen - Lohko A (Finland)
  248,  // Kakkonen - Lohko B (Finland)
  249,  // Kakkonen - Lohko C (Finland)
  271,  // NB I (Hungary)
  272,  // NB II (Hungary)
  283,  // Liga I (Romania)
  284,  // Liga II (Romania)
  286,  // Super Liga (Serbia)
  287,  // Prva Liga (Serbia)
  288,  // Premier Soccer League (South-Africa) - Note: Also in South African section
  332,  // Super Liga (Slovakia)
  333,  // Premier League (Ukraine)
  334,  // Persha Liga (Ukraine)
  336,  // Druha Liga (Ukraine)
  373,  // 1. SNL (Slovenia)
  374,  // 2. SNL (Slovenia)
];

// Saudi Pro League
export const SAUDI_PRO_LEAGUE = [
  307,  // Pro League (Saudi-Arabia)
  308,  // Division 1 (Saudi-Arabia)
  504,  // King's Cup (Saudi-Arabia)
  826,  // Super Cup (Saudi-Arabia)
];

// South African League
export const SOUTH_AFRICAN_LEAGUE = [
  288,  // Premier Soccer League (South-Africa)
  384,  // Premier Soccer League (South Africa) - if different
];

// Zimbabwean League
export const ZIMBABWEAN_LEAGUE = [
  401,  // Premier Soccer League (Zimbabwe)
];

// AFCON (Africa Cup of Nations)
export const AFCON = [
  6,    // Africa Cup of Nations (World)
  36,   // Africa Cup of Nations - Qualification (World)
  538,  // Africa Cup of Nations U20 (World)
];

// UEFA Competitions
export const UEFA_COMPETITIONS = [
  2,    // UEFA Champions League (World)
  3,    // UEFA Europa League (World)
  12,   // CAF Champions League (World) - Note: This is CAF, not UEFA, but keeping for now
  14,   // UEFA Youth League (World)
  16,   // CONCACAF Champions League (World) - Note: This is CONCACAF, not UEFA
  17,   // AFC Champions League (World) - Note: This is AFC, not UEFA
  27,   // OFC Champions League (World) - Note: This is OFC, not UEFA
  38,   // UEFA U21 Championship (World)
  493,  // UEFA U19 Championship (World)
  525,  // UEFA Champions League Women (World)
  531,  // UEFA Super Cup (World)
  743,  // UEFA Championship - Women (World)
  823,  // Nasjonal U19 Champions League (Norway)
  848,  // UEFA Europa Conference League (World)
  850,  // UEFA U21 Championship - Qualification (World)
  886,  // UEFA U17 Championship - Qualification (World)
  893,  // UEFA U19 Championship - Qualification (World)
  918,  // UEFA U19 Championship - Women (World)
  921,  // UEFA U17 Championship (World)
  1040, // UEFA Nations League - Women (World)
  1083, // UEFA Championship - Women - Qualification (World)
  1102, // UEFA U17 Championship - Women (World)
  1140, // AFC Women's Champions League (World) - Note: This is AFC, not UEFA
  1162, // AGCFF Gulf Champions League (World) - Note: This is Gulf, not UEFA
  1164, // CAF Women's Champions League (World) - Note: This is CAF, not UEFA
  1191, // UEFA Europa Cup - Women (World)
];

// International Competitions
export const INTERNATIONAL_MATCHES = [
  2,    // UEFA Champions League (World)
  3,    // UEFA Europa League (World)
  6,    // Africa Cup of Nations (World)
  10,   // Friendlies (World)
  11,   // CONMEBOL Sudamericana (World)
  12,   // CAF Champions League (World)
  13,   // CONMEBOL Libertadores (World)
  15,   // FIFA Club World Cup (World)
  16,   // CONCACAF Champions League (World)
  17,   // AFC Champions League (World)
  18,   // AFC Cup (World)
  20,   // CAF Confederation Cup (World)
  22,   // CONCACAF Gold Cup (World)
  23,   // EAFF E-1 Football Championship (World)
  27,   // OFC Champions League (World)
  36,   // Africa Cup of Nations - Qualification (World)
  38,   // UEFA U21 Championship (World)
  490,  // World Cup - U20 (World)
  493,  // UEFA U19 Championship (World)
  525,  // UEFA Champions League Women (World)
  531,  // UEFA Super Cup (World)
  533,  // CAF Super Cup (World)
  534,  // CONCACAF Caribbean Club Shield (World)
  538,  // Africa Cup of Nations U20 (World)
  540,  // CONMEBOL Libertadores U20 (World)
  541,  // CONMEBOL Recopa (World)
  587,  // World Cup - U17 (World)
  666,  // Friendlies Women (World)
  667,  // Friendlies Clubs (World)
  743,  // UEFA Championship - Women (World)
  771,  // COSAFA U20 Championship (World)
  772,  // Leagues Cup (World)
  773,  // Sudamericano U20 (World)
  848,  // UEFA Europa Conference League (World)
  850,  // UEFA U21 Championship - Qualification (World)
  856,  // CONCACAF Caribbean Club Championship (World)
  858,  // CONCACAF Gold Cup - Qualification (World)
  859,  // COSAFA Cup (World)
  860,  // Arab Cup (World)
  869,  // CECAFA Club Cup (World)
  885,  // Campeones Cup (World)
  886,  // UEFA U17 Championship - Qualification (World)
  890,  // U20 Elite League (World)
  893,  // UEFA U19 Championship - Qualification (World)
  903,  // The Atlantic Cup (World)
  904,  // SheBelieves Cup (World)
  908,  // ASEAN Championship U23 (World)
  910,  // Youth Viareggio Cup (World)
  914,  // Tournoi Maurice Revello (World)
  918,  // UEFA U19 Championship - Women (World)
  921,  // UEFA U17 Championship (World)
  926,  // Copa America Femenina (World)
  937,  // Emirates Cup (World)
  940,  // COTIF Tournament (World)
  949,  // CONMEBOL Libertadores Femenina (World)
  950,  // World Cup - U17 - Women (World)
  963,  // CONCACAF U17 (World)
  965,  // AFC U20 Asian Cup (World)
  970,  // CONMEBOL - U17 (World)
  973,  // CAF Cup of Nations - U17 (World)
  1001, // CONCACAF Women U20 (World)
  1008, // CAFA Nations Cup (World)
  1012, // AFC U17 Asian Cup (World)
  1013, // All-Island Cup - Women (World)
  1028, // Concacaf Central American Cup (World)
  1038, // King's Cup (World)
  1039, // Premier League International Cup (World)
  1040, // UEFA Nations League - Women (World)
  1070, // AFC U20 Asian Cup - Women (World)
  1077, // WAFF Championship U23 (World)
  1081, // CONMEBOL - U17 Femenino (World)
  1083, // UEFA Championship - Women - Qualification (World)
  1089, // UAE-Qatar - Super Shield (World)
  1102, // UEFA U17 Championship - Women (World)
  1123, // Qatar-UAE Super Cup (World)
  1129, // ASEAN Club Championship (World)
  1132, // AFC Challenge League (World)
  1136, // CONCACAF W Champions Cup (World)
  1140, // AFC Women's Champions League (World)
  1162, // AGCFF Gulf Champions League (World)
  1164, // CAF Women's Champions League (World)
  1168, // FIFA Intercontinental Cup (World)
  1169, // EAFF E-1 Football Championship - Qualification (World)
  1186, // FIFA Club World Cup - Play-In (World)
  1188, // EAFF E-1 Football Championship - Women (World)
  1189, // Asean Championship Women (World)
  1191, // UEFA Europa Cup - Women (World)
  1206, // CONMEBOL Nations League Women (World)
];

// Combined list of all allowed league IDs
export const ALLOWED_LEAGUE_IDS = [
  ...MAJOR_EUROPEAN_LEAGUES,
  ...SAUDI_PRO_LEAGUE,
  ...SOUTH_AFRICAN_LEAGUE,
  ...ZIMBABWEAN_LEAGUE,
  ...AFCON,
  ...UEFA_COMPETITIONS,
  ...INTERNATIONAL_MATCHES,
];

/**
 * Check if a league should be included based on ID
 */
export const isLeagueAllowed = (leagueId) => {
  if (!leagueId) return false;
  const id = typeof leagueId === 'string' ? parseInt(leagueId, 10) : leagueId;
  return ALLOWED_LEAGUE_IDS.includes(id);
};

/**
 * Check if a league should be included based on name/country
 * Fallback method if league ID is not available
 */
export const isLeagueAllowedByName = (leagueName, country) => {
  if (!leagueName) return false;
  
  const name = leagueName.toLowerCase();
  // Handle country being a string, object with name property, or undefined
  let countryName = '';
  if (typeof country === 'string') {
    countryName = country.toLowerCase();
  } else if (country && typeof country === 'object' && country.name) {
    countryName = country.name.toLowerCase();
  } else if (country && typeof country === 'object' && country.country) {
    countryName = country.country.toLowerCase();
  }
  
  // Major European countries
  const europeanCountries = [
    'england', 'spain', 'italy', 'germany', 'france', 'portugal', 'netherlands',
    'belgium', 'scotland', 'turkey', 'greece', 'switzerland', 'austria', 'denmark',
    'poland', 'czech republic', 'russia', 'ukraine', 'sweden', 'norway', 'croatia',
    'serbia', 'romania', 'bulgaria', 'hungary',
  ];
  
  // Check for major European leagues
  const majorLeagueNames = [
    'premier league', 'la liga', 'serie a', 'bundesliga', 'ligue 1',
    'eredivisie', 'super lig', 'primeira liga', 'jupiler', 'premiership',
  ];
  
  if (europeanCountries.includes(countryName) || 
      majorLeagueNames.some(league => name.includes(league))) {
    return true;
  }
  
  // Check for specific leagues
  if (name.includes('saudi') || name.includes('pro league')) return true;
  if (name.includes('south africa') || name.includes('premier soccer')) return true;
  if (name.includes('zimbabwe')) return true;
  if (name.includes('afcon') || name.includes('africa cup')) return true;
  if (name.includes('uefa') || name.includes('champions league') || 
      name.includes('europa league') || name.includes('conference league')) return true;
  if (name.includes('world cup') || name.includes('european championship') ||
      name.includes('copa america') || name.includes('nations league')) return true;
  
  return false;
};

/**
 * Filter leagues array to only include allowed leagues
 */
export const filterAllowedLeagues = (leagues) => {
  return leagues.filter(league => {
    const leagueId = league.id || league.league?.id || league.leagueId;
    const leagueName = league.name || league.league?.name || '';
    const country = league.country || league.country?.name || '';
    
    return isLeagueAllowed(leagueId) || isLeagueAllowedByName(leagueName, country);
  });
};

