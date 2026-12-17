# Photoalbum

Uniwersalny, statyczny album podróżniczy z mapą świata, ciągłą animowaną trasą samolotu oraz adaptacyjnymi kompozycjami 1–4 zdjęć. Bez frameworka i zewnętrznych usług.

## Uruchomienie

```bash
python -m http.server 8000
```

Otwórz http://localhost:8000. Bez prywatnych danych aplikacja używa `content.example.json`.

## Model danych

- Skopiuj `content.example.json` do lokalnego `content.json`.
- Dodaj rozdziały do `chapters`, a strony do `pages`.
- Każda strona zawiera jeden opis, tytuł, lokalizację, układ `caption` lub `overlay` i 1–4 zdjęcia.
- Zdjęcia mają identyfikator, ścieżkę `src`, wymiary, opcjonalną datę ISO i flagę `printCandidate`.
- W rozdziale można skonfigurować orientacyjną mapę: `map.longitude`, `map.latitude`, opcjonalne `map.highlight` (tablica wielokątów [lon,lat]).
- Zdjęcia trafiają do prywatnego katalogu `assets/`. Oryginały zachowaj oddzielnie. W aplikacji obrazy są pokazywane przez object-fit: contain, bez kadrowania.

## Edycja

Tryb Edytuj umożliwia zmianę opisów oraz ukrycie i przywrócenie zdjęć. Zmiany pozostają w localStorage przeglądarki; przycisk eksportu zapisuje je do pliku JSON, który można przekazać do kolejnej wersji źródłowej.

## Prywatność i wdrożenie

Repozytorium jest publiczne, więc nie umieszczaj tutaj prawdziwych zdjęć, metadanych EXIF, osobistych opisów ani prywatnych plików konfiguracyjnych. Katalog assets oraz content.json są ignorowane przez Git. To repozytorium jest kopią uniwersalnej warstwy aplikacji; prywatne wdrożenie jest wykonywane oddzielnie i nie jest automatycznie synchronizowane z GitHub.

Wersja drukowana jest odrębnym etapem. Wymiary stron, marginesy, spady i kierunek trasy zostaną ustalone dla docelowego formatu.
