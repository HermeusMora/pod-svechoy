# Под свечой

> **Кат-сцены · экспериментальная ветка · 31 декабря 2026 г.**
>
> Скачайте [index.html](index.html) и откройте в браузере с WebGL. Можно играть без сети. При спуске в колодец Приюта камера следует за фонарём. У входа в логово Хранителя начинается его выход. Обе победы получили собственные сцены.
>
> «Пропустить», пробел, Enter или Escape возвращают управление. В настройках изображения выберите «Все», «Только ключевые» или «Выкл.». Чтобы посмотреть эпизоды отдельно, выполните `python3 tests/cinema/build.py index.html cinema.html` и откройте созданный файл. Его перемотка не затрагивает сохранения.
>
> Сохранения используют префикс `film01:`. В пределах одного источника браузер читает предыдущие версии, начиная с `ash01:`, и пишет в отдельное хранилище.
>
> [Что смотреть и проверять](docs/HANDOFF.md) · [Изменения](docs/CHANGELOG.md) · [Результаты тестов](docs/BENCHMARKS.md) · [Выбор архитектуры](docs/COUNCIL.md)

Трёхмерный рогалик от первого лица в духе игр PS1. Вы спускаетесь со свечой в катакомбы под старой часовней: десять глубин, от погоста до логова Хранителя. Пока горит свеча, тьма ждёт.

## Как играть

- **В браузере, на компьютере и телефоне:** https://hermeusmora.github.io/pod-svechoy/
  Ничего устанавливать не нужно. На телефоне лучше держать экран горизонтально.
- **Программа для Windows:** скачайте `.exe` из раздела [Релизы](https://github.com/HermeusMora/pod-svechoy/releases) и запустите, установка не нужна.
  Windows может предупредить о неизвестном издателе: нажмите «Подробнее», потом «Выполнить в любом случае».
- **Без интернета:** скачайте файл [`index.html`](index.html) (кнопка «Download raw file») и откройте его в Chrome, Edge или Firefox. Всё вшито в один файл.

Прогресс хранится у вас: в браузере для сайта и файла, в папке пользователя для программы.

## Управление

**Компьютер.** WASD: ходьба, Shift: бег, мышь: обзор, левая кнопка или пробел: удар, Q: умение героя (у Стража щит, также правая кнопка),
E: действие, колесо мыши: выбор предмета, F: применить его, 1–8: быстрое применение, Tab: меню героя, I: сумка, J: дневник, M: карта этажа, Esc: пауза.
F11 или Alt+Enter в программе: полный экран.

**Телефон.** Левый палец: ходьба (у края джойстика бег), правый палец: обзор. Кнопка с мечом: удар, рядом умение героя.
Колесо предметов внизу: край выбирает предмет, середина применяет. «Меню» открывает героя, снаряжение, сумку, навыки и дневник. Нажмите на мини-карту, чтобы открыть карту этажа.

## Авторы

Игра: mirodirr и Claude.

Ассеты сторонних авторов:

| Набор | Автор | Лицензия |
|---|---|---|
| [PSX Dungeon Boxes and Barrels Pack](https://mcsteeg.itch.io/psx-dungeon-boxes-and-barrels-pack) (ящики, бочки, сундук) | MCSTEEG | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [PSX Style Modular Low Poly Dungeon](https://blendervoyage.itch.io/psx-style-modular-low-poly-dungeon), [PSX Style Modular Low Poly Graveyard](https://blendervoyage.itch.io/psx-style-low-poly-modular-graveyard) (книги, гроб, надгробия) | BlenderVoyage | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [PS1 Medieval Weapons](https://opengameart.org/content/ps1-medieval-weapons-sword-spear-shield-and-mace) | Cassie-OrbitGames | CC0 |
| [3D Retro Medieval/Fantasy Building Kit](https://chilly-durango.itch.io/medieval-building-parts) | chilly_durango | CC0 |
| [Tiny Texture Pack 2](https://screamingbrainstudios.itch.io/tiny-texture-pack-2) | Screaming Brain Studios | CC0 |

Шрифты [Handjet](https://fonts.google.com/specimen/Handjet) и [Ruslan Display](https://fonts.google.com/specimen/Ruslan+Display): SIL Open Font License 1.1.
Движок [three.js](https://threejs.org) r128: лицензия MIT, © 2010–2021 three.js authors.
