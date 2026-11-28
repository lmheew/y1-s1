// Search tags, the Formulas tab and the lesson icons of the Linear Algebra page (math/linear-algebra/).
const R = String.raw;
const NOV24 = '2026-11-24';
const NOV29 = '2026-11-29';

// search tags for the practice problems (by id)
export const tags = {
  '1.1': 'size m×n rows columns entry element a_ij index row first',
  '1.2': 'sum difference add subtract same size entry by entry',
  '1.3': 'scalar multiple combination 3A − 2B distributive law simplify',
  '1.4': 'defined not defined same size sum difference scalar multiple keeps the size',
  '1.5': 'equality equal matrices unknowns entries no solution',
  '1.6': 'matrix equation solve for X scalar multiple',
  '1.7': 'two unknown matrices add subtract equations',
  '1.8': 'transpose A^T rows become columns size combination not defined',
  '1.9': 'expand collect linear combination simplify first distributive',
  '1.10': 'product defined sizes inner numbers outer numbers all products squares',
  '1.11': 'all products of two matrices squares defined row times column',
  '1.12': 'AB BA product order not commutative commute',
  '1.13': 'commute AX = XA find all matrices equal entries',
  '1.14': 'square of a sum (A+B)^2 AB BA expansion trap',
  '1.15': 'scalar triple product cross product volume parallelepiped determinant coplanar',
  '1.16': 'determinant 2×2 ad − bc equation',
};

// Formula groups: `quiz` starts with the lesson's day label (its class numbers), which the night-before sheet matches,
// then the class the group comes from.
export const formulas = [
  { id: 'g1', title: 'Sums and scalar multiples', quiz: 'Classes 35–40 · 24 Nov', added: NOV24, rows: [
    ['Matrix and its entries', R`A=(a_{ij}),\quad i\text{: row},\ j\text{: column}`],
    ['Equality (same size)', R`A=B\iff a_{ij}=b_{ij}\ \text{for all }i,j`],
    ['Sum and difference (same size)', R`(A\pm B)_{ij}=a_{ij}\pm b_{ij}`],
    ['Scalar multiple', R`(rA)_{ij}=r\,a_{ij}`],
    ['Difference', R`A-B=A+(-1)B`],
    ['Commutative law', R`A+B=B+A`],
    ['Associative law', R`(A+B)+C=A+(B+C)`],
    ['Distributive law over a sum of matrices', R`r(A+B)=rA+rB`],
    ['Distributive law over a sum of numbers', R`(r+s)A=rA+sA`],
  ] },
  { id: 'g1b', title: 'Products, the transpose and a first look at determinants', quiz: 'Classes 35–40 · 26 Nov', added: NOV29, rows: [
    ['Transpose', R`(A^T)_{ij}=a_{ji},\quad (A^T)^T=A`],
    ['When AB is defined', R`(m\times n)(n\times p)\to m\times p`],
    ['Entry of a product', R`(AB)_{ij}=\sum_{k=1}^{n}a_{ik}b_{kj}`],
    ['Associative law', R`(AB)C=A(BC)`],
    ['Distributive law on the left', R`A(B+C)=AB+AC`],
    ['Distributive law on the right', R`(A+B)C=AC+BC`],
    ['Numbers move freely', R`r(AB)=(rA)B=A(rB)`],
    ['Identity matrix', R`AI=IA=A`],
    ['Order matters', R`AB\ne BA\ \text{in general}`],
    ['Square of a sum', R`(A+B)^2=A^2+AB+BA+B^2`],
    ['2 × 2 determinant', R`\begin{vmatrix}a&b\\c&d\end{vmatrix}=ad-bc`],
    ['Scalar triple product', R`\mathbf a\cdot(\mathbf b\times\mathbf c)=\begin{vmatrix}a_1&a_2&a_3\\b_1&b_2&b_3\\c_1&c_2&c_3\end{vmatrix}`],
    ['Volume of a parallelepiped', R`V=|\mathbf a\cdot(\mathbf b\times\mathbf c)|`],
  ] },
];

export const GRAPHS = {};
export const GRAPHS_ADDED = '';

// the lesson icons (48 × 48, drawn like Calculus midterm 2's)
const big = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true" class="tile-ic">${body}</svg>`;
export const UNIT_ICONS = {
  // a matrix: brackets around a grid of entries
  u1: big('<path d="M14 8H9v32h5M34 8h5v32h-5"/><circle cx="18.5" cy="17" r="2.6" class="lime-fill"/><circle cx="29.5" cy="17" r="2.4"/><circle cx="18.5" cy="31" r="2.4"/><circle cx="29.5" cy="31" r="2.6" class="lime-fill"/>'),
  // a determinant: bars, with the two diagonals of ad − bc
  u2: big('<path d="M11 8v32M37 8v32"/><path d="M17 15h4M27 15h4M17 33h4M27 33h4"/><path d="M19 19l10 10M29 19L19 29" class="lime-stroke"/>'),
  // simultaneous equations: a brace and three lines
  u3: big('<path d="M15 8c-3 0-4.5 1.5-4.5 4.5v7c0 2.5-1.5 4.5-3.5 4.5 2 0 3.5 2 3.5 4.5v7c0 3 1.5 4.5 4.5 4.5"/><path d="M20 14h20M20 24h20M20 34h20"/><path d="M20 14h7M20 24h7M20 34h7" class="lime-stroke"/>'),
  // an application: a square and its image under a linear map
  u4: big('<rect x="7" y="22" width="13" height="13"/><path d="M28 35l5-13h12l-5 13z" class="lime-stroke"/><path d="M14 16c4-6 10-7 16-3M27.5 10.5l3 3-4 1"/>'),
  habits: big('<rect x="9" y="7" width="30" height="35" rx="3"/><path d="M15 17l3 3 5-5" class="lime-stroke"/><path d="M27 18h6M15 28h18M15 35h12"/>'),
};
