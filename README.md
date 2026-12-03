# Complex Differentiation Lab

An interactive, offline teaching lab for **Module 1 of Complex Analysis and Transforms (102903/MA200B)**: complex numbers and regions, complex functions, limits, continuity, differentiability, analytic functions and the Cauchy–Riemann equations, harmonic functions and the Milne-Thomson method, conformal mapping, critical and fixed points, standard transformations and bilinear transformations.

It is plain HTML, CSS and JavaScript, with no libraries, no internet connection, no build step and no subfolders.

## Files

| File | What it is |
|---|---|
| `index.html` | The page structure: menu, sections, text |
| `style.css` | The black blackboard theme and layout |
| `app.js` | All figures, animations, experiments, the question bank and the answer checking |
| `README.md` | This file |

## Run it

- **On your computer:** keep the three files together in one folder and double-click `index.html`. It opens in Chrome or Edge, with no internet needed.
- **On GitHub Pages** (one link for students):
  1. Create a new repository on GitHub.
  2. Choose **Add file → Upload files** and drag in all four files.
  3. Go to **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
  4. After a minute it is live at `https://<your-username>.github.io/<repository-name>/`.

## Sections

1. **Home:** an animated hero figure (the grid morphing under z², eᶻ, 1/z and sin z).
2. **Learning objectives**
3. **Concept Board:** 16 steps, each with a live figure.
4. **Animated Visualisation:** the mapping studio, with 11 functions and 9 shapes, Play, Pause, Step forward, and a draggable probe that shows f(z), f′(z), the local stretch and turn, and whether the map is conformal at that point.
5. **Virtual Lab:** a limit explorer, a Cauchy–Riemann checker, harmonic functions with the Milne-Thomson method (or type your own u), and a bilinear transformation builder.
6. **Solved examples:** a formula explorer plus 10 step-by-step examples from the notes.
7. **Real-life applications:** AC circuits, flow past a cylinder, heat in a plate, the Joukowski airfoil, and the Smith chart.
8. **Question Lab:** 25 mixed questions (multiple choice, true or false, fill in the blank, numerical, match the following, diagram, click on the figure) with a score and a performance summary.
9. **CS Question Bank:** every question from the module notes (67), each set in a Computer Science application and grouped by topic, plus 30 extra practice questions. Answers are checked, and every question has a worked solution.
10. **Summary:** key results, a concept map, common mistakes, and corrections to the notes.

## Classroom controls

- **→ / ←** or **Page Down / Page Up** (presentation clickers) step through the Concept Board.
- **Presentation** hides the menus and enlarges the text; **Esc** leaves it.
- **Full screen**, **Show all solutions** and **Reset all** are in the top bar.
- Every section has its own link, for example `index.html#concepts`, `#visual` or `#bank`.

## Answer checking

Typed expressions are checked by evaluating them at several points, so any equivalent form is accepted. For example, `x^2 - y^2`, `x² − y²` and `(x-y)(x+y)` all count, and a harmonic conjugate is accepted with any added constant. Numbers can be typed as fractions or with `sqrt` and `pi`. Common slips are named: swapped parts, a sign error, or an *i* left in a real part.

## Editing questions

In `app.js`:
- `const NB=[` holds the question bank from the notes, and `const XB=[` the extra practice questions. Each entry has a topic `t`, a CS area `ar`, the context `ctx`, the task `q`, an answer type (`choice`, `uv`, `val`, `conj`, `num` or `proof`) and solution steps `s`.
- `const QS=[` holds the Question Lab.
