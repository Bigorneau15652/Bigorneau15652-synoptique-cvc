# Synoptique CVC

Éditeur de schémas de principe de chauffage, ventilation et climatisation. L'outil fonctionne entièrement dans le navigateur, sans installation et sans connexion internet. Le dessin est vectoriel et s'exporte en PDF, SVG ou PNG.

## Ouvrir l'outil

Télécharger le dépôt (bouton vert « Code », puis « Download ZIP »), extraire le dossier, puis ouvrir le fichier `index.html` dans Chrome, Edge ou Firefox par un double-clic.

## Utilisation

La bande verticale de droite contient la bibliothèque de pictogrammes, classée par thème. Chaque thème se déplie avec la flèche située devant son nom. La barre de recherche en haut de la bande filtre tous les thèmes. Un picto se glisse sur la feuille, ou se place au centre de la vue par un double-clic sur sa vignette.

La bande horizontale du haut regroupe les menus Fichier, Feuille, Cartouche et Légende, puis les outils : sélection, main, trait, cadre, texte et gomme. Viennent ensuite la rotation, le miroir, annuler et rétablir, la couleur, l'épaisseur, le style du trait, la flèche de sens d'écoulement, et enfin les réglages de grille et d'aimantation.

Les boutons en bas à droite de la zone de dessin servent à zoomer, dézoomer, recentrer sur la feuille entière ou ajuster la vue au dessin. La molette de la souris zoome aussi. Pour déplacer la vue, maintenir la barre d'espace enfoncée en glissant, ou utiliser l'outil Main.

### Tracer des tuyauteries

Avec l'outil Trait, chaque clic ajoute un point. Un double-clic, un clic droit ou la touche Entrée termine le tracé. Un tracé qui se termine sur un point de raccordement d'un picto s'arrête automatiquement. Les extrémités restent accrochées aux pictos : en déplaçant un picto, les traits qui lui sont reliés suivent et gardent leurs angles droits. Le mode orthogonal est actif par défaut et la touche Maj l'inverse temporairement. Une jonction en T affiche automatiquement un point.

Pour modifier un trait existant, le sélectionner puis glisser les carrés bleus. Un double-clic sur un segment ajoute un sommet, un double-clic sur un sommet le supprime.

### Étiquettes des pictos

Un picto sélectionné affiche ses propriétés dans le panneau de gauche : référence, DN, débit, puissance, marque et modèle, note. Chaque information se coche pour s'afficher ou non sur le dessin. La position de l'étiquette, l'angle, l'échelle et la couleur se règlent dans le même panneau.

### Cartouche et légende

Le bouton Cartouche ouvre le formulaire du cartouche (maître d'ouvrage, opération, titre, lot, auteur, phase, date, échelle, numéro de plan, indice) et permet d'importer un logo. Le cartouche se place seul en bas à droite du cadre, quelle que soit la taille de la feuille.

Le bouton Légende crée une légende automatique à partir des pictos et des traits présents sur le dessin. Le texte de chaque ligne se saisit dans le panneau de gauche. Chaque ligne peut être masquée, et la légende peut s'étendre sur plusieurs colonnes.

### Pictos personnalisés

Le bouton « Importer un picto SVG » en bas de la bande de droite ajoute un fichier SVG au thème « Mes pictos (SVG) ». Le picto est redimensionné à 10 mm et dispose de quatre points de raccordement. La bibliothèque personnelle est conservée dans le navigateur et les pictos utilisés sont aussi enregistrés dans les fichiers de dessin.

### Enregistrer et exporter

Le menu Fichier propose Enregistrer (fichier `.synoptique.json` à garder et à rouvrir plus tard), ainsi que l'export en PDF vectoriel à la taille exacte de la feuille, en SVG et en PNG. Le dernier dessin est aussi conservé automatiquement dans le navigateur.

## Raccourcis clavier

| Touche | Action |
| --- | --- |
| V, H, L, B, T, E | Sélection, main, trait, cadre, texte, gomme |
| R, Maj+R | Rotation de 90° dans un sens ou dans l'autre |
| M | Miroir |
| G | Afficher ou masquer la grille |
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
| `js/model.js` | Modèle du dessin, cartouche, légende, exports |
| `js/pdf.js` | Génération du PDF vectoriel |
| `js/app.js` | Interface et interactions |
