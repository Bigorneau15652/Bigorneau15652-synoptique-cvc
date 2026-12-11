# Synoptique CVC

Éditeur de schémas de principe de chauffage, ventilation et climatisation. L'outil fonctionne entièrement dans le navigateur, sans installation et sans connexion internet. Le dessin est vectoriel et s'exporte en PDF, SVG ou PNG.

## Ouvrir l'outil

Télécharger le dépôt (bouton vert « Code », puis « Download ZIP »), extraire le dossier, puis ouvrir le fichier `index.html` dans Chrome, Edge ou Firefox par un double-clic.

## Utilisation

La bande verticale de droite contient la bibliothèque de pictogrammes, classée par thème. Chaque thème se déplie avec la flèche située devant son nom. La barre de recherche en haut de la bande filtre tous les thèmes. Un picto se glisse sur la feuille, ou se place au centre de la vue par un double-clic sur sa vignette. La bibliothèque compte 200 pictos. La recherche porte sur le nom, les abréviations courantes (ECS, PAC, CTA, DRV, Distech, Socomec…) et le nom du thème. Une étoile sur chaque vignette ajoute le picto aux favoris, affichés en tête de liste. Les huit derniers pictos posés sont rappelés dans « Récemment utilisés ». Un survol d'une demi-seconde affiche un aperçu agrandi avec le nom, le thème et le nombre de points de raccordement. Le premier bouton à droite de la recherche bascule entre vignettes et liste, le second replie ou déplie tous les thèmes. La languette située sur le bord droit de l'écran (ou la touche P) replie la bande pour agrandir la zone de dessin.

La bande horizontale du haut regroupe, sous forme d'icônes, les menus Fichier et Feuille puis les boutons Cartouche, Légende et Tableau. Chacun des trois boutons affiche ou masque l'élément d'un clic sur l'icône, et sa petite flèche noire ouvre les options (modifier, supprimer). Viennent ensuite les outils : sélection, main, trait, cadre, texte et gomme. Viennent ensuite la rotation, le miroir, annuler et rétablir, la couleur, l'épaisseur, le style du trait, la flèche de sens d'écoulement, et enfin la grille et l'aimantation. Le bouton de grille change à chaque clic d'état : quadrillage, points, puis grille masquée (icône barrée). Sa flèche ouvre le pas, la couleur et l'aimantation, et la réglette voisine règle l'intensité de la grille ou des points.

Les boutons en bas à droite de la zone de dessin servent à zoomer, dézoomer, recentrer sur la feuille entière ou ajuster la vue au dessin. La molette de la souris zoome aussi. Pour déplacer la vue, maintenir la barre d'espace enfoncée en glissant, ou utiliser l'outil Main.

### Tracer des tuyauteries

Avec l'outil Trait, chaque clic ajoute un point. Un double-clic, un clic droit ou la touche Entrée termine le tracé. Un tracé qui se termine sur un point de raccordement d'un picto s'arrête automatiquement. Les extrémités restent accrochées aux pictos : en déplaçant un picto, les traits qui lui sont reliés suivent et gardent leurs angles droits. Le mode orthogonal est actif par défaut et la touche Maj l'inverse temporairement. Une jonction en T affiche automatiquement un point.

Pour modifier un trait existant, le sélectionner puis glisser les carrés bleus. Un double-clic sur un segment ajoute un sommet, un double-clic sur un sommet le supprime.

### Étiquettes des pictos

Un picto sélectionné affiche ses propriétés dans le panneau de gauche : référence, DN, débit, puissance, marque et modèle, note. Chaque information se coche pour s'afficher ou non sur le dessin. La position de l'étiquette, l'angle, l'échelle et la couleur se règlent dans le même panneau.

### Cartouche et légende

Le bouton Cartouche affiche ou masque le cartouche de la feuille. Sa flèche, option « Modifier le cartouche », ouvre le formulaire du cartouche (maître d'ouvrage, opération, titre, lot, auteur, phase, date, échelle, numéro de plan, indice) et permet d'importer un logo. Le cartouche se place seul en bas à droite du cadre, quelle que soit la taille de la feuille.

Le bouton Légende crée une légende (puis l'affiche ou la masque d'un clic) automatique à partir des pictos et des traits présents sur le dessin. Le texte de chaque ligne se saisit dans le panneau de gauche. Chaque ligne peut être masquée, et la légende peut s'étendre sur plusieurs colonnes.

### Feuilles multiples

Un fichier peut contenir plusieurs feuilles, chacune avec son format, son orientation et son cartouche. Les onglets se trouvent en bas à gauche de la zone de dessin. Le bouton « + » ajoute une feuille qui reprend le format et les champs du cartouche de la feuille active. Pour changer l'ordre des feuilles, il suffit d'attraper l'onglet et de le glisser à sa nouvelle place. Un double-clic sur un onglet le renomme. Un clic droit sur l'onglet ouvre un menu pour renommer, dupliquer ou supprimer la feuille. Dans le formulaire du cartouche, une case permet de recopier le maître d'ouvrage, l'opération, le lot, l'auteur, la phase et la date sur toutes les feuilles. Le logo est commun à toutes les feuilles.

### Tableau récapitulatif des équipements

Le bouton Tableau crée un tableau à partir des pictos dont l'étiquette est renseignée (repère, DN, débit, puissance, marque et modèle, note) ou dont la désignation est saisie. La désignation est un champ du panneau de gauche, propre au tableau, qui ne s'affiche pas sur le picto. Le tableau est trié par repère et se met à jour seul. Le panneau de gauche permet de choisir les colonnes, de limiter le tableau à la feuille active ou de l'étendre à toutes les feuilles, et d'exporter le contenu en CSV (séparateur point-virgule, lisible directement dans Excel).

### Rotation à la souris (pictos et textes)

Un picto ou un texte sélectionné affiche une flèche ronde reliée à sa forme, comme dans PowerPoint. Il suffit de l'attraper et de tourner d'un côté ou de l'autre. La flèche reste du même côté de la forme et tourne avec elle. L'angle se cale tous les 15°, et la touche Alt permet un angle libre. Les traits reliés au picto suivent la rotation.

### Pictos personnalisés

Le bouton « Importer un picto SVG » en bas de la bande de droite ajoute un fichier SVG au thème « Mes pictos (SVG) ». Le picto est redimensionné à 10 mm et dispose de quatre points de raccordement. La bibliothèque personnelle est conservée dans le navigateur et les pictos utilisés sont aussi enregistrés dans les fichiers de dessin. Le crayon d'une vignette personnalisée la renomme. Les boutons « Exporter mes pictos » et « Importer une bibliothèque » échangent la bibliothèque personnelle sous forme de fichier, par exemple entre deux postes. À l'import, les pictos déjà présents sont conservés et les définitions invalides sont ignorées.

### Enregistrer et exporter

Dans Chrome et Edge, l'outil enregistre automatiquement chaque modification dans un fichier `.synoptique.json` que vous choisissez. Le menu Fichier, Nouveau dessin, demande immédiatement l'emplacement du fichier, et Ouvrir un fichier relie le dessin au fichier ouvert. L'indicateur situé en bas à droite de la zone de dessin affiche l'état de l'enregistrement : un clic dessus permet de choisir le fichier ou de le reconnecter après une réouverture du navigateur, qui exige un clic pour des raisons de sécurité. Un fichier ouvert reste inchangé tant que l'autorisation d'écriture n'est pas accordée. Dans Firefox, qui ne permet pas cet enregistrement direct, Ctrl+S télécharge le fichier.

L'export PDF propose toutes les feuilles dans un seul PDF multipage, ou la feuille courante seule. Le SVG et le PNG concernent la feuille courante. Le dernier dessin est en plus conservé dans le navigateur à chaque modification. Les fichiers créés avec la première version de l'outil (une seule feuille) s'ouvrent normalement.

## Raccourcis clavier

| Touche | Action |
| --- | --- |
| V, H, L, B, T, E | Sélection, main, trait, cadre, texte, gomme |
| R, Maj+R | Rotation de 90° dans un sens ou dans l'autre |
| M | Miroir |
| G | Changer l'état de la grille (quadrillage, points, masquée) |
| P | Replier ou afficher la bibliothèque de droite |
| O | Mode orthogonal |
| Flèches | Déplacer de 1 mm (Maj : d'un pas de grille) |
| Ctrl+Z, Ctrl+Y | Annuler, rétablir |
| Ctrl+C, Ctrl+V, Ctrl+D | Copier, coller, dupliquer |
| Ctrl+G, Ctrl+Maj+G | Grouper, dégrouper |
| Ctrl+A | Tout sélectionner |
| Ctrl+S, Ctrl+O | Enregistrer, ouvrir |
| Suppr | Supprimer |

## Remarque sur les symboles

Les textes des normes (ISO 14617, NF EN 12792) sont payants et ne sont pas reproduits ici. Les pictos suivent les conventions courantes de représentation des schémas de principe CVC. Toute forme peut être remplacée par un SVG personnalisé si votre bureau d'études utilise une autre présentation.

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `index.html` | Page de l'outil |
| `css/style.css` | Mise en forme |
| `js/symbols.js` | Bibliothèque de pictos et import SVG |
| `js/model.js` | Modèle du dessin, feuilles, cartouche, légende, tableau, exports |
| `js/pdf.js` | Génération du PDF vectoriel |
| `js/app.js` | Interface et interactions |
