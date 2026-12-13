// Search tags, the Formulas tab and the lesson icons of the Linear Algebra page (math/linear-algebra/).
const R = String.raw;
const NOV24 = '2026-11-24';
const NOV29 = '2026-11-29';
const NOV30 = '2026-11-30';
const DEC10 = '2026-12-10';
const DEC14 = '2026-12-14';

// search tags for the practice problems (by id)
export const tags = {
  '1.1': 'size m×n rows columns entry element a_ij index row first',
  '1.2': 'sum difference add subtract same size entry by entry',
  '1.3': 'scalar multiple combination 3A − 2B distributive law simplify',
  '1.4': 'defined not defined same size sum difference scalar multiple keeps the size',
  '1.5': 'equality equal matrices unknowns entries no solution',
  '1.8': 'transpose A^T rows become columns size combination not defined',
  '1.9': 'expand collect linear combination simplify first distributive',
  '1.10': 'product defined sizes inner numbers outer numbers all products squares',
  '1.11': 'all products of two matrices squares defined row times column',
  '1.12': 'AB BA product order not commutative commute',
  '1.15': 'scalar triple product cross product volume parallelepiped determinant coplanar',
  '1.16': 'determinant 2×2 ad − bc equation',
  '1.18': 'inverse 2×2 formula ad − bc swap change signs singular no inverse invertible',
  '1.19': 'solve a linear system with the inverse Ax = b x = A^-1 b simultaneous equations',
  '1.20': 'matrix equation AX = B XA = B A^-1 B B A^-1 left right side order',
  '1.21': 'inverse of a product (AB)^-1 = B^-1 A^-1 reversed order transpose inverse (A^T)^-1',
  '1.22': 'matrix polynomial p(A) constant times I Cayley inverse from a polynomial',
  '1.23': 'diagonal matrix diag powers inverse DA scales rows',
  '1.24': 'triangular upper lower product diagonal entries invertible transpose',
  '1.25': 'symmetric matrix A^T = A a_ij = a_ji product commute M M^T M^T M',
  '1.27': 'standard matrix from a formula T(e_1) T(e_2) columns coefficients linear transformation',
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
  '5.1': 'conjugate Hermitian conjugate A* conjugate transpose complex matrix size n×m column row',
  '5.2': 'K^T K K* K product transpose Hermitian conjugate complex Hermitian real diagonal |z|^2 symmetric',
  '5.3': 'Hermitian matrix unknowns real parameters two cases p = 0 mirror entries conjugate real and imaginary parts',
  '5.4': 'orthogonal matrix Q^T Q = I unknowns columns length 1 right angles inverse transpose determinant ±1',
  '5.5': 'unitary U* U = I determinant ±1 not enough Hermitian |3H| |H*| real iH H^2',
  '2.8': 'every determinant defined square only complex proportional rows zero anti-diagonal triangle swaps',
  '2.9': 'block triangular block trick |A+B||A−B| swap columns and rows 5×5 4×4',
  '2.10': 'n×n pattern min(i,j) subtract each row from the one below triangle product odd numbers',
  '2.11': 'determinant with a constant parameter factor row operations zero invertible 4×4',
  '2.12': 'Vandermonde product of differences parameter t zero equal rows',
  '6.1': 'every inverse defined square singular determinant zero 2×2 inverse proportional rows',
  '6.2': '3×3 inverse cofactors adjugate adj transpose divide by the determinant check',
  '6.3': '3×3 inverse row reduction Gauss–Jordan (B|I) both halves solve a system',
  '8.1': 'linear transformation two points unknown coordinates combination representation matrix M′M^-1 preimage point S',
  '8.2': 'rotation 120 degrees 90 matrix rotate a point turn back inverse transpose composition map then rotate',
  '8.3': 'orthogonal transformation keeps lengths A^T A = I segment length space 3D',
  '3.1': 'simultaneous equations matrix form Ax = b augmented matrix row echelon form unique roots back substitution determinant pivots',
  '3.2': 'indeterminate roots parameters free unknowns rank four unknowns two parameters',
  '3.3': 'constant a unique indeterminate no roots rank cases factor determinant',
  '3.4': 'row echelon form rank A rank (A|b) no roots unique roots parameters zero row',
  '9.1': 'LDU decomposition multipliers pivots L D U row echelon form determinant',
  '9.2': 'symmetric LDL^T inverse U^-1 D^-1 L^-1 L inverse reciprocals',
};

// Formula groups: `quiz` starts with the lesson's day label (its class numbers), which the night-before sheet matches,
// then the class the group comes from.
// The formula groups follow the parts (their kicker is the part, which the night-before sheet matches); a group with new
// rows is New again from the day they went up.
export const formulas = [
  { id: 'g1', title: 'Sums and scalar multiples', quiz: 'Part 1', added: NOV24, rows: [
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
  { id: 'g1b', title: 'Products and the transpose', quiz: 'Part 1', added: NOV29, rows: [
    ['Transpose', R`(A^T)_{ij}=a_{ji},\quad (A^T)^T=A`],
    ['When AB is defined', R`(m\times n)(n\times p)\to m\times p`],
    ['Entry of a product', R`(AB)_{ij}=\sum_{k=1}^{n}a_{ik}b_{kj}`],
    ['Associative law', R`(AB)C=A(BC)`],
    ['Distributive law on the left', R`A(B+C)=AB+AC`],
    ['Distributive law on the right', R`(A+B)C=AC+BC`],
    ['Numbers move freely', R`r(AB)=(rA)B=A(rB)`],
    ['Identity matrix', R`AI=IA=A`],
    ['Order matters', R`AB\ne BA\ \text{in general}`],
    ['Transpose of a sum and of a multiple', R`(A\pm B)^T=A^T\pm B^T,\quad (kA)^T=kA^T`],
    ['Transpose of a product', R`(AB)^T=B^TA^T`],
  ] },
  { id: 'g5', title: 'Complex matrices', quiz: 'Part 2', added: DEC14, rows: [
    ['Conjugate of a number', R`\overline{a+bi}=a-bi,\quad z\bar z=|z|^2`],
    ['Hermitian conjugate (A* of an m × n matrix is n × m)', R`A^*=\bar A^{\,T},\quad (A^*)_{ij}=\overline{a_{ji}}`],
    ['Its rules', R`(A^*)^*=A,\quad (A+B)^*=A^*+B^*`],
    ['A multiple and a product', R`(kA)^*=\bar k\,A^*,\quad (AB)^*=B^*A^*`],
    ['Symmetric matrix', R`A^T=A,\quad a_{ij}=a_{ji}`],
    ['Always symmetric', R`(AA^T)^T=AA^T,\quad (A^TA)^T=A^TA`],
    ['Hermitian matrix: a real diagonal, conjugate mirror entries', R`A^*=A,\quad a_{ji}=\overline{a_{ij}}`],
    ['Always Hermitian', R`(A^*A)^*=A^*A`],
    ['Orthogonal matrix (real)', R`Q^TQ=I,\quad Q^{-1}=Q^T`],
    ['Unitary matrix (complex)', R`U^*U=I,\quad U^{-1}=U^*`],
    ['Their determinants', R`|A^*|=\overline{|A|},\quad |Q|=\pm1,\quad |\det U|=1`],
    ['An orthogonal matrix keeps lengths', R`|Q\mathbf x|=|\mathbf x|`],
  ] },
  { id: 'g2', title: 'Determinants', quiz: 'Part 3', added: DEC14, rows: [
    ['2 × 2 determinant', R`\begin{vmatrix}a&b\\c&d\end{vmatrix}=ad-bc`],
    ['Minor and cofactor', R`C_{ij}=(-1)^{i+j}M_{ij}`],
    ['Signs of the cofactors', R`\begin{pmatrix}+&-&+\\-&+&-\\+&-&+\end{pmatrix}`],
    ['Expansion along row i', R`|A|=\sum_{j=1}^{n}a_{ij}C_{ij}`],
    ['Expansion along column j', R`|A|=\sum_{i=1}^{n}a_{ij}C_{ij}`],
    ['3 × 3, along row 1', R`|A|=a_{11}C_{11}+a_{12}C_{12}+a_{13}C_{13}`],
    ["Another row's cofactors", R`\sum_{j=1}^{n}a_{kj}C_{ij}=0\quad(k\ne i)`],
    ['Triangular or diagonal', R`|A|=a_{11}a_{22}\cdots a_{nn}`],
    ['Block triangle (A and D square)', R`\begin{vmatrix}A&B\\O&D\end{vmatrix}=|A||D|`],
    ['The block trick (A and B square, of one size)', R`\begin{vmatrix}A&B\\B&A\end{vmatrix}=|A+B|\,|A-B|`],
    ['Vandermonde, 3 × 3', R`\begin{vmatrix}1&a&a^2\\1&b&b^2\\1&c&c^2\end{vmatrix}=(b-a)(c-a)(c-b)`],
    ['Scalar triple product', R`\mathbf a\cdot(\mathbf b\times\mathbf c)=\begin{vmatrix}a_1&a_2&a_3\\b_1&b_2&b_3\\c_1&c_2&c_3\end{vmatrix}`],
    ['Volume of a parallelepiped', R`V=|\mathbf a\cdot(\mathbf b\times\mathbf c)|`],
  ] },
  { id: 'g2b', title: 'Rules of determinants', quiz: 'Part 3', added: DEC10, rows: [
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
  { id: 'g6', title: 'Inverses', quiz: 'Part 4', added: DEC14, rows: [
    ['Inverse', R`AA^{-1}=A^{-1}A=I`],
    ['Inverse of a 2 × 2 matrix (ad − bc ≠ 0)', R`\begin{pmatrix}a&b\\c&d\end{pmatrix}^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}`],
    ['Adjugate: the cofactors, transposed', R`(\operatorname{adj}A)_{ij}=C_{ji}`],
    ['Inverse by cofactors (|A| ≠ 0)', R`A^{-1}=\frac{1}{|A|}\operatorname{adj}A`],
    ['Why it works', R`A\operatorname{adj}A=|A|I`],
    ['Inverse by row reduction', R`(A\mid I)\longrightarrow(I\mid A^{-1})`],
    ['Solving with the inverse', R`A\mathbf x=\mathbf b\iff\mathbf x=A^{-1}\mathbf b`],
    ['Matrix equations', R`AX=B\iff X=A^{-1}B,\quad XA=B\iff X=BA^{-1}`],
    ['Inverse of a product', R`(AB)^{-1}=B^{-1}A^{-1}`],
    ['Inverse of an inverse and of a multiple', R`(A^{-1})^{-1}=A,\quad (kA)^{-1}=\frac{1}{k}A^{-1}`],
    ['Transpose of an inverse', R`(A^T)^{-1}=(A^{-1})^T`],
  ] },
  { id: 'g1e', title: 'The Cayley–Hamilton theorem', quiz: 'Part 5', added: DEC10, rows: [
    ['Matrix polynomial', R`p(A)=a_0I+a_1A+\dots+a_mA^m`],
    ['Cayley–Hamilton, for A = (a b; c d)', R`A^2-(a+d)A+(ad-bc)I=O`],
    ['The inverse from it (ad − bc ≠ 0)', R`A^{-1}=\frac{1}{ad-bc}\big((a+d)I-A\big)`],
    ['A polynomial in A: divide by φ(x) = x² − (a+d)x + (ad − bc) and keep the remainder', R`p(x)=q(x)\varphi(x)+r(x)\ \Rightarrow\ p(A)=r(A)`],
  ] },
  { id: 'g1d', title: 'Linear transformations', quiz: 'Part 6', added: DEC14, rows: [
    ['Linear: sums', R`T(\mathbf u+\mathbf v)=T(\mathbf u)+T(\mathbf v)`],
    ['Linear: multiples', R`T(k\mathbf u)=kT(\mathbf u)`],
    ['A linear T keeps the origin', R`T(\mathbf 0)=\mathbf 0`],
    ['Combinations go to the same combinations', R`T(k_1\mathbf u+k_2\mathbf v)=k_1T(\mathbf u)+k_2T(\mathbf v)`],
    ['Standard matrix', R`[T]=\big(\,T(\mathbf e_1)\mid\cdots\mid T(\mathbf e_n)\,\big)`],
    ['The matrix from two points (as columns)', R`A=(\mathrm P'\ \mathrm Q')(\mathrm P\ \mathrm Q)^{-1}`],
    ['The point that moves to S′', R`\mathrm S=A^{-1}\mathrm S'`],
    ['Rotation through θ, anticlockwise', R`R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}`],
    ['Rotation through 120°', R`R_{120^\circ}=\frac{1}{2}\begin{pmatrix}-1&-\sqrt3\\\sqrt3&-1\end{pmatrix}`],
    ['Turning back', R`R_\theta^{-1}=R_{-\theta}=R_\theta^T`],
    ['First f, then g', R`[g\circ f]=[g]\,[f]`],
  ] },
  { id: 'g3', title: 'Simultaneous linear equations', quiz: 'Part 7', added: DEC14, rows: [
    ['Matrix form and augmented matrix', R`A\mathbf x=\mathbf b,\quad (A\mid\mathbf b)`],
    ['Unique roots (n unknowns)', R`\operatorname{rank}A=\operatorname{rank}(A\mid\mathbf b)=n`],
    ['Indeterminate roots, with n − rank A parameters', R`\operatorname{rank}A=\operatorname{rank}(A\mid\mathbf b)<n`],
    ['No roots', R`\operatorname{rank}A<\operatorname{rank}(A\mid\mathbf b)`],
    ['A square system', R`\text{unique roots}\iff|A|\ne0`],
  ] },
  { id: 'g9', title: 'LDU decomposition', quiz: 'Part 8', added: DEC14, rows: [
    ['Diagonal inverse (no d_i = 0)', R`D^{-1}=\operatorname{diag}\big(\tfrac{1}{d_1},\dots,\tfrac{1}{d_n}\big)`],
    ['Triangular matrix', R`\text{invertible}\iff\text{no }0\text{ on the diagonal}`],
    ['The decomposition (no row swaps)', R`A=LDU`],
    ['Its determinant: the product of the pivots', R`|A|=d_1d_2\cdots d_n`],
    ['A symmetric matrix', R`A=LDL^T`],
    ['The inverse', R`A^{-1}=U^{-1}D^{-1}L^{-1}`],
    ['L⁻¹ of a 3 × 3 with 1s on the diagonal', R`\begin{aligned}&\begin{pmatrix}1&0&0\\l_{21}&1&0\\l_{31}&l_{32}&1\end{pmatrix}^{-1}\\&=\begin{pmatrix}1&0&0\\-l_{21}&1&0\\l_{21}l_{32}-l_{31}&-l_{32}&1\end{pmatrix}\end{aligned}`],
    ['U⁻¹ of a 3 × 3 with 1s on the diagonal', R`\begin{aligned}&\begin{pmatrix}1&u_{12}&u_{13}\\0&1&u_{23}\\0&0&1\end{pmatrix}^{-1}\\&=\begin{pmatrix}1&-u_{12}&u_{12}u_{23}-u_{13}\\0&1&-u_{23}\\0&0&1\end{pmatrix}\end{aligned}`],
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
  // an application: a square and its image under a linear map (Application, Classes 54–59, comes back once taught)
  u4: big('<rect x="7" y="22" width="13" height="13"/><path d="M28 35l5-13h12l-5 13z" class="lime-stroke"/><path d="M14 16c4-6 10-7 16-3M27.5 10.5l3 3-4 1"/>'),
  // complex matrices: a matrix with the star of A*
  u5: big('<path d="M14 8H9v32h5M34 8h5v32h-5"/><path d="M24 14v20M15.3 19l17.4 10M15.3 29l17.4-10" class="lime-stroke"/>'),
  // inverses: there and back again
  u6: big('<path d="M9 17h26l-6-6M39 31H13l6 6"/><circle cx="24" cy="24" r="3" class="lime-fill"/>'),
  // the Cayley–Hamilton theorem: powers that come round again
  u7: big('<path d="M37 26a13 13 0 1 1-4.5-11.5"/><path d="M34 7v8h-8" class="lime-stroke"/>'),
  // linear transformations: a square and its image
  u8: big('<rect x="7" y="22" width="13" height="13"/><path d="M28 35l5-13h12l-5 13z" class="lime-stroke"/><path d="M14 16c4-6 10-7 16-3M27.5 10.5l3 3-4 1"/>'),
  // LDU: a lower triangle and an upper one
  u9: big('<path d="M7 14v27h27z"/><path d="M14 7h27v27z" class="lime-stroke"/>'),
  habits: big('<rect x="9" y="7" width="30" height="35" rx="3"/><path d="M15 17l3 3 5-5" class="lime-stroke"/><path d="M27 18h6M15 28h18M15 35h12"/>'),
};
