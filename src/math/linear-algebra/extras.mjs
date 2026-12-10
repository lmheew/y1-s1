// Search tags, the Formulas tab and the lesson icons of the Linear Algebra page (math/linear-algebra/).
const R = String.raw;
const NOV24 = '2026-11-24';
const NOV29 = '2026-11-29';
const NOV30 = '2026-11-30';
const DEC10 = '2026-12-10';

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
  '1.17': 'zero matrix product AB = O zero divisors cancellation law fails AC = AB singular',
  '1.18': 'inverse 2×2 formula ad − bc swap change signs singular no inverse invertible',
  '1.19': 'solve a linear system with the inverse Ax = b x = A^-1 b simultaneous equations',
  '1.20': 'matrix equation AX = B XA = B A^-1 B B A^-1 left right side order',
  '1.21': 'inverse of a product (AB)^-1 = B^-1 A^-1 reversed order transpose inverse (A^T)^-1',
  '1.22': 'matrix polynomial p(A) constant times I Cayley inverse from a polynomial',
  '1.23': 'diagonal matrix diag powers inverse DA scales rows',
  '1.24': 'triangular upper lower product diagonal entries invertible transpose',
  '1.25': 'symmetric matrix A^T = A a_ij = a_ji product commute M M^T M^T M',
  '1.26': 'matrix transformation T_A domain codomain R^n R^m image standard unit vectors e_1 columns',
  '1.27': 'standard matrix from a formula T(e_1) T(e_2) columns coefficients linear transformation',
  '1.28': 'linear or not linearity test T(0) = 0 shift additive homogeneous standard matrix',
  '1.29': 'operator reflection y = x projection x-axis rotation pi/3 pi/2 standard matrix image',
  '1.30': 'linear transformation from two images linearity combination standard matrix',
  '1.31': 'Cayley–Hamilton theorem A^2 − (a+d)A + (ad−bc)I = O trace power A^3 inverse from the equation',
  '1.32': 'Cayley–Hamilton polynomial in A divide remainder reduce powers p(A)',
  '2.1': 'determinant triangular upper lower product of the diagonal zero on the diagonal',
  '2.2': 'minor cofactor sign (−1)^(i+j) cofactor expansion row column 3×3 determinant',
  '2.3': 'cofactor expansion 4×4 column with zeros one nonzero entry sign',
  '2.4': 'row operations row reduction triangular form add a multiple of a row determinant 4×4',
  '2.5': 'determinant zero proportional rows columns multiple equal rows spot without expanding',
  '2.6': 'rules |AB| = |A||B| |kA| = k^n|A| |A^-1| = 1/|A| |A^T| = |A| product transpose inverse',
  '2.7': 'invertible singular determinant zero parameter k no inverse',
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
  { id: 'g1c', title: 'Inverses, and diagonal, triangular and symmetric matrices', quiz: 'Classes 35–40 · 30 Nov', added: NOV30, rows: [
    ['Zero matrix', R`A+O=A,\quad A-A=O,\quad AO=O`],
    ['No cancellation law', R`AB=AC\ \text{does not give}\ B=C`],
    ['Inverse', R`AA^{-1}=A^{-1}A=I`],
    ['Inverse of a 2 × 2 matrix (ad − bc ≠ 0)', R`\begin{pmatrix}a&b\\c&d\end{pmatrix}^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}`],
    ['Solving with the inverse', R`A\mathbf x=\mathbf b\iff\mathbf x=A^{-1}\mathbf b`],
    ['Inverse of a product', R`(AB)^{-1}=B^{-1}A^{-1}`],
    ['Inverse of an inverse and of a multiple', R`(A^{-1})^{-1}=A,\quad (kA)^{-1}=\frac{1}{k}A^{-1}`],
    ['Powers', R`A^0=I,\quad A^{-n}=(A^{-1})^n`],
    ['Laws of exponents', R`A^rA^s=A^{r+s},\quad (A^r)^s=A^{rs}`],
    ['Matrix polynomial', R`p(A)=a_0I+a_1A+\dots+a_mA^m`],
    ['Transpose of a sum and of a multiple', R`(A\pm B)^T=A^T\pm B^T,\quad (kA)^T=kA^T`],
    ['Transpose of a product', R`(AB)^T=B^TA^T`],
    ['Transpose of an inverse', R`(A^T)^{-1}=(A^{-1})^T`],
    ['Diagonal matrix', R`D^k=\operatorname{diag}(d_1^k,\dots,d_n^k)`],
    ['Triangular matrix', R`\text{invertible}\iff\text{no }0\text{ on the diagonal}`],
    ['Symmetric matrix', R`A^T=A,\quad a_{ij}=a_{ji}`],
    ['Always symmetric', R`(AA^T)^T=AA^T,\quad (A^TA)^T=A^TA`],
  ] },
  { id: 'g1d', title: 'Linear transformations', quiz: 'Classes 35–40 · 1 Dec', added: NOV30, rows: [
    ['Matrix transformation (A is m × n)', R`T_A(\mathbf x)=A\mathbf x,\quad T_A:\mathbb{R}^n\to\mathbb{R}^m`],
    ['Linear: sums', R`T(\mathbf u+\mathbf v)=T(\mathbf u)+T(\mathbf v)`],
    ['Linear: multiples', R`T(k\mathbf u)=kT(\mathbf u)`],
    ['A linear T keeps the origin', R`T(\mathbf 0)=\mathbf 0`],
    ['Standard matrix', R`[T]=\big(\,T(\mathbf e_1)\mid\cdots\mid T(\mathbf e_n)\,\big)`],
    ['Reflection about the x-axis', R`\begin{pmatrix}1&0\\0&-1\end{pmatrix}`],
    ['Reflection about the y-axis', R`\begin{pmatrix}-1&0\\0&1\end{pmatrix}`],
    ['Reflection about the line y = x', R`\begin{pmatrix}0&1\\1&0\end{pmatrix}`],
    ['Projection onto the x-axis', R`\begin{pmatrix}1&0\\0&0\end{pmatrix}`],
    ['Projection onto the y-axis', R`\begin{pmatrix}0&0\\0&1\end{pmatrix}`],
    ['Rotation through θ, anticlockwise', R`R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}`],
    ['Scaling by k', R`kI=\begin{pmatrix}k&0\\0&k\end{pmatrix}`],
  ] },
  { id: 'g1e', title: 'The Cayley–Hamilton theorem', quiz: 'Classes 35–40 · 3 Dec', added: DEC10, rows: [
    ['Cayley–Hamilton, for A = (a b; c d)', R`A^2-(a+d)A+(ad-bc)I=O`],
    ['The inverse from it (ad − bc ≠ 0)', R`A^{-1}=\frac{1}{ad-bc}\big((a+d)I-A\big)`],
    ['A polynomial in A: divide by φ(x) = x² − (a+d)x + (ad − bc) and keep the remainder', R`p(x)=q(x)\varphi(x)+r(x)\ \Rightarrow\ p(A)=r(A)`],
  ] },
  { id: 'g2', title: 'Determinants', quiz: 'Classes 41–46 · 4–8 Dec', added: DEC10, rows: [
    ['Minor and cofactor', R`C_{ij}=(-1)^{i+j}M_{ij}`],
    ['Signs of the cofactors', R`\begin{pmatrix}+&-&+\\-&+&-\\+&-&+\end{pmatrix}`],
    ['Expansion along row i', R`|A|=\sum_{j=1}^{n}a_{ij}C_{ij}`],
    ['Expansion along column j', R`|A|=\sum_{i=1}^{n}a_{ij}C_{ij}`],
    ['3 × 3, along row 1', R`|A|=a_{11}C_{11}+a_{12}C_{12}+a_{13}C_{13}`],
    ['Triangular or diagonal', R`|A|=a_{11}a_{22}\cdots a_{nn}`],
  ] },
  { id: 'g2b', title: 'Rules of determinants', quiz: 'Classes 41–46 · 4–8 Dec', added: DEC10, rows: [
    ['Swap two rows', R`|A'|=-|A|`],
    ['Multiply one row by k', R`|A'|=k|A|`],
    ['Add a multiple of one row to another', R`|A'|=|A|`],
    ['A zero row, or two proportional rows (or columns)', R`|A|=0`],
    ['Product', R`|AB|=|A||B|`],
    ['Transpose', R`|A^T|=|A|`],
    ['Multiple (A is n × n)', R`|kA|=k^n|A|`],
    ['Inverse', R`|A^{-1}|=\frac{1}{|A|}`],
    ['Invertible', R`A^{-1}\ \text{exists}\iff|A|\ne0`],
    ['A sum', R`|A+B|\ne|A|+|B|\ \text{in general}`],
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
