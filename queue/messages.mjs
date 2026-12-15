// Fictional examples for the latest customer message on each ticket.
// Only T-41 has a specific promised update time in the published exercise.
export const english={
  customer:'Latest customer message',draft:'Suggested reply',sent:'Simulated reply',
  follow:'Follow-up for the next shift',none:'No simulated follow-ups yet.',
  save:'Download shift notes (.txt)',
  cases:{
    'T-41':[
      'My report still hasn’t downloaded. Should I start another export?',
      'I’m sorry you’ve been waiting. Please hold off on another export while I check the first one. Could you send just the export ID from the activity page? I’ll update you by 10:15 UTC, even if it’s still running.',
      'Update by 10:15 UTC. Check the original export before suggesting a retry.'
    ],
    'T-42':[
      'Thanks, I tried that. The invitation still says it expired.',
      'Thanks for checking. I’ll check which invitation is current. Please send the time of the most recent invitation and your time zone. Keep the link private.',
      'Check the invitation history and confirm whether the latest invitation works.'
    ],
    'T-43':[
      'The dashboard still shows yesterday’s numbers. Has it refreshed?',
      'I’ll compare the last refresh with the date shown on your dashboard. Which time zone is selected? There’s no need to share the report.',
      'Compare the refresh time with the dashboard time zone and confirm the reporting date.'
    ],
    'T-44':['Where can I change the display language?'],
    'T-45':[
      'I changed my email preferences, but I still get the daily summary.',
      'I’ll check when the last summary was scheduled. When did you change the setting? Please include the time zone and leave out the email contents.',
      'Compare the preference change with the scheduled delivery and confirm the next send.'
    ]
  }
}
export const french={
  customer:'Dernier message du client',draft:'Réponse proposée',sent:'Réponse simulée',
  follow:'Suivi pour la prochaine équipe',none:'Aucun suivi simulé pour le moment.',
  save:'Télécharger la note de relève (.txt)',
  cases:{
    'T-41':[
      'Mon rapport ne se télécharge toujours pas. Dois-je relancer l’export ?',
      'Désolé pour cette attente. Avant de relancer l’export, laissez-moi vérifier le premier envoi. Pouvez-vous me donner uniquement l’identifiant de l’export dans l’historique des activités ? Je vous donnerai des nouvelles d’ici 10 h 15 UTC, même si l’export est encore en cours.',
      'Donner des nouvelles avant 10:15 UTC. Vérifier le premier export avant de proposer un nouvel essai.'
    ],
    'T-42':[
      'Merci, j’ai essayé. L’invitation est toujours indiquée comme expirée.',
      'Merci d’avoir essayé. Je vais vérifier quelle invitation est valide. À quelle heure avez-vous reçu la dernière invitation ? Précisez votre fuseau horaire et gardez le lien pour vous.',
      'Vérifier l’historique des invitations et confirmer que la plus récente fonctionne.'
    ],
    'T-43':[
      'Le tableau de bord affiche encore les chiffres d’hier. A-t-il été mis à jour ?',
      'Je vais comparer la dernière mise à jour avec la date affichée. Quel fuseau horaire est sélectionné ? Pas besoin d’envoyer le rapport.',
      'Comparer l’heure de mise à jour au fuseau horaire du tableau de bord et confirmer la date du rapport.'
    ],
    'T-44':['Où puis-je changer la langue d’affichage ?'],
    'T-45':[
      'J’ai changé mes préférences, mais je reçois toujours le résumé quotidien.',
      'Je vais vérifier quand le dernier envoi a été programmé. À quelle heure avez-vous changé ce réglage ? Précisez le fuseau horaire, sans transmettre le contenu du courriel.',
      'Comparer l’heure du changement à celle de l’envoi programmé et confirmer la suite.'
    ]
  }
}
