# NAONED ATELIER

trst

Migration fidèle de https://naonedatelier.fr/ vers Astro, à partir du site consulté le 22 octobre 2026. La page d’accueil et les 11 pages de réalisations conservent leurs adresses, leurs images et leur identité visuelle.

## Développement

Utiliser Node.js 22.12 ou une version ultérieure. Node.js 24 LTS est recommandé.

```sh
npm ci
npm run dev
```

Le site est accessible à l’adresse http://127.0.0.1:4321. Pour utiliser aussi le formulaire dans l’environnement local Cloudflare :

```sh
npm run build
npm run preview
```

Le serveur de développement Astro seul ne traite pas `/api/devis`.

## Vérifications

```sh
npm run cf:types
npm run check
npm test
npm run build
npx wrangler deploy --dry-run
```

Le fichier `worker-configuration.d.ts` est généré à partir de la configuration Wrangler. Le régénérer après une modification des liaisons Cloudflare. Les tests simulent l’envoi des courriels sans envoyer de véritables messages.

## Déploiement sur Cloudflare Workers

Astro génère des pages statiques, servies par Workers Static Assets. Seules les adresses `/api/*` exécutent le code du Worker. Aucun serveur Node.js, PHP ou base de données n’est nécessaire.

1. Connecter Wrangler au compte Cloudflare souhaité avec `npx wrangler login`.
2. Configurer le service de courriel avant le premier envoi. Pour ce formulaire à destinataire fixe, activer Email Routing pour `naonedatelier.fr` et ajouter `naoned-atelier44@gmail.com` comme adresse de destination vérifiée : le propriétaire de cette boîte doit cliquer sur le lien de validation envoyé par Cloudflare. Cette voie permet les envois gratuits vers un destinataire vérifié. L’activation d’Email Routing configure les enregistrements MX du domaine : vérifier au préalable les éventuelles boîtes de réception déjà utilisées. Email Sending constitue une autre voie, avec sa propre activation de domaine et les conditions du forfait Cloudflare.
3. Exécuter `npm run deploy`.
4. Associer le domaine personnalisé `naonedatelier.fr` au Worker dans Cloudflare. Rediriger `www` vers le domaine principal si nécessaire. Conserver le site actuel jusqu’à la vérification du nouveau déploiement.
5. Envoyer une véritable demande de devis, avec des photos, et vérifier sa réception après l’activation du service de courriel.

La liaison `EMAIL` autorise l’expéditeur `devis@naonedatelier.fr` et le destinataire `naoned-atelier44@gmail.com`. Aucune clé d’API n’est nécessaire. La préparation du dépôt n’a créé aucune ressource distante et n’a pas déployé le site.

Pour Workers Builds : commande de construction `npm run build`, commande de déploiement `npx wrangler deploy`.

## Fonctionnement du formulaire

Le visiteur renseigne ses coordonnées, son projet et son message, accepte l’utilisation de ses informations pour lui répondre et peut ajouter des photos. Le navigateur envoie les données à `/api/devis` avec la méthode POST et le format `multipart/form-data`.

Le Worker contrôle l’origine de la demande, les champs obligatoires, le consentement et les fichiers. Il applique une limite de cinq demandes par minute et par adresse IP, avec le mécanisme de limitation Cloudflare, ainsi qu’un champ invisible destiné à détecter les robots. Les photos sont limitées à cinq fichiers JPEG, PNG ou WebP, de 5 Mio chacun et de 15 Mio au total. Le corps de la requête est limité à 16 Mio.

Cloudflare Email Service envoie ensuite un courriel de `devis@naonedatelier.fr` à `naoned-atelier44@gmail.com`, contenant les coordonnées, le message et les photos en pièces jointes. Le champ `Reply-To` contient l’adresse du visiteur : répondre au courriel permet donc de lui répondre directement.

Après acceptation de l’envoi par le service, le visiteur arrive sur `/merci/`. Cela ne garantit pas que le message a été reçu dans la boîte principale du destinataire. Si le service renvoie une erreur, le site propose un contact direct par téléphone ou courriel. Les informations ne sont pas enregistrées dans une base de données ou un espace de stockage du site ; elles sont transmises au service de courriel puis conservées dans la messagerie du destinataire selon ses propres règles.

Le formulaire fonctionne aussi sans JavaScript, avec une redirection après traitement. Dans l’environnement local Cloudflare, le service de courriel est simulé : une confirmation locale ne constitue pas un véritable envoi. Une vérification en production reste nécessaire après l’activation du domaine.

## Performances et référencement

- Pages HTML générées à la construction ; petit script JavaScript pour la navigation et le formulaire, sans bibliothèque d’interface cliente.
- Images locales converties en WebP adaptatif. Image principale chargée en priorité ; autres images chargées à la demande, avec dimensions explicites.
- Polices variables latines hébergées localement, avec `font-display: swap` ; fichiers versionnés mis en cache durablement.
- Description et adresse canonique uniques, langue française, métadonnées Open Graph et Twitter, image de partage, plan du site, `robots.txt` et données structurées JSON-LD.
- Conservation du jeton de vérification Google et des adresses des réalisations. Pages utilitaires exclues de l’indexation.
- Cartes de réalisations entièrement cliquables, navigation au clavier, lien d’évitement, états de focus visibles et prise en compte des préférences de réduction des animations.

Aucun outil de suivi ni cookie de mesure d’audience n’est ajouté.

## Modification du contenu

- `src/pages/index.astro` : sections de la page d’accueil et formulaire.
- `src/data/projects.json` : titres, descriptions et catégories des réalisations, sous forme de texte brut.
- `src/pages/realisation/[slug].astro` : modèle des pages de réalisations.
- `src/layouts/Layout.astro` : métadonnées et données structurées de l’entreprise.
- `src/styles/global.css` : Tailwind v4, thème et composants reprenant les dimensions du site d’origine.
- `src/assets/` : images originales du site ; Astro génère les variantes de production.
- `worker/index.ts` : traitement des demandes de devis.

En cas de changement de domaine, modifier `astro.config.mjs`, `public/robots.txt`, les identifiants des données structurées et l’expéditeur autorisé dans `wrangler.jsonc` et `worker/index.ts`. Vérifier l’exactitude des mentions légales et des assurances avant la mise en ligne.

La construction, les vérifications Astro/TypeScript, les tests du Worker et la simulation de déploiement ont été exécutés. Les pages générées ont été contrôlées pour leurs liens, leurs images et leurs métadonnées. L’automatisation du navigateur n’étant pas disponible, la vérification visuelle sur ordinateur et mobile reste à effectuer. Aucun score Lighthouse n’est annoncé.


## Diagnostic du formulaire

Le Worker de production s’appelle `naonedatelier-fr` (nom déclaré dans `wrangler.jsonc`). Utiliser `npx wrangler tail naonedatelier-fr --format json` pour observer les erreurs lors d’une demande. Un échec d’envoi produit un événement `quote_email_failed` avec le code Cloudflare, par exemple `E_SENDER_NOT_VERIFIED` ou `E_RECIPIENT_NOT_ALLOWED`. Le contenu des demandes et les coordonnées des visiteurs ne sont pas ajoutés à ces journaux.

Vérifications utiles, sans envoyer de courriel :

```sh
npx wrangler email routing addresses list
npx wrangler email sending list
```

Une liaison `EMAIL` déployée ne suffit pas à activer le service. Vérifier séparément l’activation du domaine et la validation du destinataire. Si les commandes renvoient `Unauthorized`, contrôler le compte connecté et ses droits ; ce résultat ne permet pas de conclure que le domaine est activé.
