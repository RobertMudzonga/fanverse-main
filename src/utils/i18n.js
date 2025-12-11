// Simple i18n implementation for multilanguage support
import AsyncStorage from '@react-native-async-storage/async-storage';

const translations = {
  en: {
    // Common
    loading: 'Loading...',
    error: 'Error',
    retry: 'Retry',
    cancel: 'Cancel',
    ok: 'OK',
    submit: 'Submit',
    search: 'Search',
    back: 'Back',
    
    // Home Screen
    loadingLatestScores: 'Loading latest scores and news...',
    liveMatches: 'Live Matches',
    upcomingMatches: 'Upcoming Matches',
    latestNews: 'Latest News',
    communityHighlights: 'Community Highlights',
    predict: 'Predict',
    live: 'Live',
    finished: 'Finished',
    
    // Matches
    joinChat: 'Join Chat',
    noMatches: 'No matches available',
    standings: 'Standings',
    
    // Predictions
    makePrediction: 'Make Your Prediction',
    predictScore: 'Predict the Score',
    quickSelect: 'Quick Select',
    submitPrediction: 'Submit Prediction',
    updatePrediction: 'Update Prediction',
    predictionsClosed: 'Predictions Closed',
    predictionsOnlyUpcoming: 'Predictions are only available for upcoming matches.',
    signUpRequired: 'Sign Up Required',
    signUpToPredict: 'Please sign up to make predictions and compete on the leaderboard!',
    signUp: 'Sign Up',
    
    // Auth
    signIn: 'Sign In',
    signOut: 'Sign Out',
    joinFanverse: 'Join Fanverse Sports',
    signInToChat: 'Sign in to chat, predict, and more!',
    
    // Chat
    typeMessage: 'Type a message...',
    send: 'Send',
    noMessages: 'No messages yet',
    
    // News
    readMore: 'Read More',
    source: 'Source',
    
    // Search
    searchTeams: 'Search Teams',
    searchLeagues: 'Search Leagues',
    searchMatches: 'Search Matches',
    noResults: 'No results found',
    
    // Blog
    createPost: 'Create Post',
    title: 'Title',
    content: 'Content',
    publish: 'Publish',
    
    // Errors
    failedToLoad: 'Failed to load data. Please check your connection.',
    requestTimeout: 'Request timeout. Please try again.',
    apiError: 'Failed to load data. Request failed with status code 403. Check your API key/host.',
  },
  es: {
    // Common
    loading: 'Cargando...',
    error: 'Error',
    retry: 'Reintentar',
    cancel: 'Cancelar',
    ok: 'OK',
    submit: 'Enviar',
    search: 'Buscar',
    back: 'Atrás',
    
    // Home Screen
    loadingLatestScores: 'Cargando últimas puntuaciones y noticias...',
    liveMatches: 'Partidos en Vivo',
    upcomingMatches: 'Próximos Partidos',
    latestNews: 'Últimas Noticias',
    communityHighlights: 'Destacados de la Comunidad',
    predict: 'Predecir',
    live: 'En Vivo',
    finished: 'Finalizado',
    
    // Matches
    joinChat: 'Unirse al Chat',
    noMatches: 'No hay partidos disponibles',
    standings: 'Clasificación',
    
    // Predictions
    makePrediction: 'Haz Tu Predicción',
    predictScore: 'Predice el Marcador',
    quickSelect: 'Selección Rápida',
    submitPrediction: 'Enviar Predicción',
    updatePrediction: 'Actualizar Predicción',
    predictionsClosed: 'Predicciones Cerradas',
    predictionsOnlyUpcoming: 'Las predicciones solo están disponibles para partidos próximos.',
    signUpRequired: 'Registro Requerido',
    signUpToPredict: '¡Por favor regístrate para hacer predicciones y competir en la tabla de clasificación!',
    signUp: 'Registrarse',
    
    // Auth
    signIn: 'Iniciar Sesión',
    signOut: 'Cerrar Sesión',
    joinFanverse: 'Únete a Fanverse Sports',
    signInToChat: '¡Inicia sesión para chatear, predecir y más!',
    
    // Chat
    typeMessage: 'Escribe un mensaje...',
    send: 'Enviar',
    noMessages: 'Aún no hay mensajes',
    
    // News
    readMore: 'Leer Más',
    source: 'Fuente',
    
    // Search
    searchTeams: 'Buscar Equipos',
    searchLeagues: 'Buscar Ligas',
    searchMatches: 'Buscar Partidos',
    noResults: 'No se encontraron resultados',
    
    // Blog
    createPost: 'Crear Publicación',
    title: 'Título',
    content: 'Contenido',
    publish: 'Publicar',
    
    // Errors
    failedToLoad: 'Error al cargar datos. Por favor verifica tu conexión.',
    requestTimeout: 'Tiempo de espera agotado. Por favor intenta de nuevo.',
    apiError: 'Error al cargar datos. La solicitud falló con código de estado 403. Verifica tu clave API/host.',
  },
  fr: {
    // Common
    loading: 'Chargement...',
    error: 'Erreur',
    retry: 'Réessayer',
    cancel: 'Annuler',
    ok: 'OK',
    submit: 'Soumettre',
    search: 'Rechercher',
    back: 'Retour',
    
    // Home Screen
    loadingLatestScores: 'Chargement des derniers scores et actualités...',
    liveMatches: 'Matchs en Direct',
    upcomingMatches: 'Prochains Matchs',
    latestNews: 'Dernières Actualités',
    communityHighlights: 'Points Forts de la Communauté',
    predict: 'Prédire',
    live: 'En Direct',
    finished: 'Terminé',
    
    // Matches
    joinChat: 'Rejoindre le Chat',
    noMatches: 'Aucun match disponible',
    standings: 'Classement',
    
    // Predictions
    makePrediction: 'Faites Votre Prédiction',
    predictScore: 'Prédire le Score',
    quickSelect: 'Sélection Rapide',
    submitPrediction: 'Soumettre la Prédiction',
    updatePrediction: 'Mettre à Jour la Prédiction',
    predictionsClosed: 'Prédictions Fermées',
    predictionsOnlyUpcoming: 'Les prédictions ne sont disponibles que pour les matchs à venir.',
    signUpRequired: 'Inscription Requise',
    signUpToPredict: 'Veuillez vous inscrire pour faire des prédictions et participer au classement!',
    signUp: "S'inscrire",
    
    // Auth
    signIn: 'Se Connecter',
    signOut: 'Se Déconnecter',
    joinFanverse: 'Rejoignez Fanverse Sports',
    signInToChat: 'Connectez-vous pour chatter, prédire et plus encore!',
    
    // Chat
    typeMessage: 'Tapez un message...',
    send: 'Envoyer',
    noMessages: 'Aucun message pour le moment',
    
    // News
    readMore: 'Lire Plus',
    source: 'Source',
    
    // Search
    searchTeams: 'Rechercher des Équipes',
    searchLeagues: 'Rechercher des Ligues',
    searchMatches: 'Rechercher des Matchs',
    noResults: 'Aucun résultat trouvé',
    
    // Blog
    createPost: 'Créer une Publication',
    title: 'Titre',
    content: 'Contenu',
    publish: 'Publier',
    
    // Errors
    failedToLoad: 'Échec du chargement des données. Veuillez vérifier votre connexion.',
    requestTimeout: 'Délai d\'attente dépassé. Veuillez réessayer.',
    apiError: 'Échec du chargement des données. La requête a échoué avec le code d\'état 403. Vérifiez votre clé API/hôte.',
  },
};

let currentLanguage = 'en';

export const setLanguage = async (lang) => {
  if (translations[lang]) {
    currentLanguage = lang;
    await AsyncStorage.setItem('@app_language', lang);
  }
};

export const getLanguage = async () => {
  try {
    // Check if we're in a browser environment (not SSR)
    if (typeof window === 'undefined') {
      return currentLanguage;
    }
    const savedLang = await AsyncStorage.getItem('@app_language');
    if (savedLang && translations[savedLang]) {
      currentLanguage = savedLang;
    }
  } catch (error) {
    // Silently fail - don't log errors during SSR or when window is not available
    if (typeof window !== 'undefined') {
      console.warn('Failed to load language preference:', error);
    }
  }
  return currentLanguage;
};

export const t = (key, params = {}) => {
  const translation = translations[currentLanguage]?.[key] || translations.en[key] || key;
  
  // Simple parameter replacement
  return translation.replace(/\{(\w+)\}/g, (match, paramKey) => {
    return params[paramKey] || match;
  });
};

// Initialize language on import (only in browser)
if (typeof window !== 'undefined') {
  getLanguage();
}

export default { t, setLanguage, getLanguage };

