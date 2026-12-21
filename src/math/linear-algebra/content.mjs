// Content for the Linear Algebra page (math/linear-algebra/, the Linear Algebra part of CLA1).
// Since 14 Dec 2026 (at the user's request: "arranged in parts", "based on the past papers and quizzes", "the most
// crucial to learn to master the test") the Summary is eight parts by topic, in the order the Christmas exam asks them,
// not one unit per block of the schedule. A part's `tested` names the in-class quizzes (11–16) and the past papers (the
// Christmas exams AY2024 and AY2025, the Linear Algebra part of the AY2022 and AY2023 finals, and the AY2023 retake) that ask it;
// its `intro` says how, in topics and counts only (never a paper's wording or numbers), and what to master. Topics no
// quiz or paper asks were cut, with their practice (1.6, 1.7, 1.13, 1.14, 1.17, 1.26, 1.28, 1.29).
// Unit ids keep their old meaning where they can: u1 matrices (Part 1), u2 determinants (Part 3), u3 simultaneous
// equations (Part 7); then u5 complex matrices (Part 2), u6 inverses (Part 4), u7 Cayley–Hamilton (Part 5), u8 linear
// transformations (Part 6) and u9 LDU (Part 8). u4 (Application, Classes 54–59, 4–15 Jan) comes back once it is taught.
// Practice: every problem has an explicit `id`, the key for its saved mark. A problem moved from another unit keeps its
// old id (1.18 is in Part 4), and a unit's own new problems are numbered unit.n (5.1, 6.1 …; Part 3's go on from 2.8).
// Append new problems and never renumber.
// Sources: most slides weren't seen. Parts 1 and 5 follow the classes; Part 3 follows Quizzes 13–15, the textbook and
// the class's determinant tricks with their class examples (as on the temporary determinants page, determinants-quiz/);
// Parts 2, 4 and 6 follow the quizzes, the past papers and the textbook (Anton, Elementary Linear Algebra); Parts 7 and 8
// were written before their classes (47–52, 15–24 Dec) from the past papers and the textbook. Match them to the slides.
// Markup: $inline$, $$display$$, **bold**, "- " list items (continuation lines join the item),
// blank line = new block. Every answer here is checked in verify.py (this folder).
const R = String.raw;
const NOV24 = '2026-11-24';
const NOV29 = '2026-11-29';
const NOV30 = '2026-11-30';
const DEC10 = '2026-12-10';
const DEC14 = '2026-12-14';
const DEC18 = '2026-12-18';
const DEC21 = '2026-12-21';

export const units = [
  {
    id: 'u1', days: 'Part 1', tested: 'Quiz 11 · 4 past papers · 1 earlier quiz', added: DEC18,
    title: 'Matrices and products',
    intro: R`**On the tests:** Quiz 11 (a size, a transpose, a combination, every product of two of three matrices), the Christmas exams AY2024 and AY2025 (every product of two of four matrices) and both finals (products with complex matrices, a system as $A\mathbf x=\mathbf b$). Of the earlier years' quizzes, AY2024 Quiz 7 asks the same as Quiz 11. **Master:** the size of each matrix first, then every product that is defined, in both orders. From Classes 35 and 36 (24 and 26 Nov), with the trace, the zero matrix, the outer product and the zero product of Classes 36, 38 and 40.`,
    ideas: R`
- **A matrix** is a rectangular array of numbers. An $m\times n$ matrix has $m$ rows and $n$ columns, and $a_{ij}$ is its entry in row $i$ and column $j$ (row first). We write $A=(a_{ij})$:
$$A=\begin{pmatrix}a_{11}&a_{12}&a_{13}\\a_{21}&a_{22}&a_{23}\end{pmatrix}\quad(2\times3)$$
- **Sum, difference and scalar multiple:** a sum or a difference needs two matrices of one size and works entry by entry; a number $r$ times $A$ multiplies every entry by $r$.
$$(A\pm B)_{ij}=a_{ij}\pm b_{ij},\qquad (rA)_{ij}=r\,a_{ij}$$
- **The laws:** for matrices $A$, $B$, $C$ of one size and numbers $r$, $s$:
$$\begin{aligned}A+B&=B+A\\(A+B)+C&=A+(B+C)\\r(A+B)&=rA+rB\\(r+s)A&=rA+sA\end{aligned}$$
So a combination is simplified first, as with numbers: $3(A-2B)-2(A-B)=A-4B$, and then only one subtraction is left to work out.
- **The class example, $2A-3B$:** double every entry of $A$, triple every entry of $B$, then subtract position by position. With
$$\begin{gathered}A=\begin{pmatrix}1&2&3\\-2&1&0\end{pmatrix}\\B=\begin{pmatrix}-1&3&0\\1&-4&2\end{pmatrix}\end{gathered}$$
the working is
$$\begin{aligned}2A-3B&=\begin{pmatrix}2+3&4-9&6-0\\-4-3&2+12&0-6\end{pmatrix}\\[4pt]&=\begin{pmatrix}5&-5&6\\-7&14&-6\end{pmatrix}\end{aligned}$$
- **Equality:** $A=B$ exactly when $A$ and $B$ have the same size and $a_{ij}=b_{ij}$ for every $i$ and $j$. So an equation between two $m\times n$ matrices is $mn$ equations, one per entry: that is how the unknowns of a Hermitian or an orthogonal matrix are found (Part 2).
- **The transpose** $A^T$: the rows of $A$ become its columns, so $(A^T)_{ij}=a_{ji}$ and an $m\times n$ matrix turns into an $n\times m$ one.
$$A=\begin{pmatrix}1&2&3\\4&5&6\end{pmatrix},\quad A^T=\begin{pmatrix}1&4\\2&5\\3&6\end{pmatrix}$$
Transposing twice gives $A$ back, and
$$\begin{aligned}(A\pm B)^T&=A^T\pm B^T\\(kA)^T&=kA^T\\(AB)^T&=B^TA^T\end{aligned}$$
The order of a product reverses.
- **The product $AB$:** defined only when the number of columns of $A$ equals the number of rows of $B$. An $m\times n$ matrix times an $n\times p$ matrix is $m\times p$, and its $(i,j)$ entry is row $i$ of $A$ times column $j$ of $B$, multiplied pair by pair and added:
$$(AB)_{ij}=\sum_{k=1}^{n}a_{ik}b_{kj}$$
- **An example:** the top-left entry here is $1\cdot5+2\cdot7=19$.
$$\begin{pmatrix}1&2\\3&4\end{pmatrix}\begin{pmatrix}5&6\\7&8\end{pmatrix}=\begin{pmatrix}19&22\\43&50\end{pmatrix}$$
The other way round gives a different matrix:
$$\begin{pmatrix}5&6\\7&8\end{pmatrix}\begin{pmatrix}1&2\\3&4\end{pmatrix}=\begin{pmatrix}23&34\\31&46\end{pmatrix}$$
- **Every product of two matrices:** write the size under each matrix, then test every ordered pair, both orders and the squares. With $A$ of size $2\times3$, $B$ of size $3\times3$ and $C$ of size $3\times1$, the products that are defined are
$$\begin{gathered}AB\ (2\times3),\quad AC\ (2\times1)\\B^2\ (3\times3),\quad BC\ (3\times1)\end{gathered}$$
and the other five, $A^2$, $BA$, $CA$, $CB$ and $C^2$, are not. Only a square matrix has a square.
- **Order matters:** in general $AB\ne BA$, and one of them may not even be defined. When $AB=BA$, $A$ and $B$ **commute**. The identity matrix $I$ ($1$ on the diagonal, $0$ elsewhere) commutes with every square matrix of its size: $AI=IA=A$.
- **The rules that still hold:**
$$\begin{aligned}(AB)C&=A(BC)\\A(B+C)&=AB+AC\\(A+B)C&=AC+BC\\r(AB)&=(rA)B=A(rB)\end{aligned}$$
- **The zero matrix and the trace:** the zero matrix $O$ has every entry $0$, so $A+O=A$ and $AO=OA=O$. The **trace** of a square matrix is the sum of its diagonal entries, $\operatorname{tr}A=a_{11}+a_{22}+\dots+a_{nn}$, and
$$\begin{gathered}\operatorname{tr}(A+B)=\operatorname{tr}A+\operatorname{tr}B\\\operatorname{tr}(kA)=k\operatorname{tr}A,\quad\operatorname{tr}A^T=\operatorname{tr}A\\\operatorname{tr}(AB)=\operatorname{tr}(BA)\end{gathered}$$
The last one holds even when $AB\ne BA$: in the example above both products have the trace $19+50=23+46=69$.
- **Inner and outer products:** for two columns $\mathbf u$ and $\mathbf v$ with $n$ entries, $\mathbf u^T\mathbf v$ ($1\times n$ times $n\times1$) is a number, the inner (dot) product, while $\mathbf u\mathbf v^T$ ($n\times1$ times $1\times n$) is an $n\times n$ matrix, the **outer product**, with $u_iv_j$ in row $i$ and column $j$. With $\mathbf u=(1,2,3)^T$ and $\mathbf v=(4,-1,2)^T$:
$$\begin{gathered}\mathbf u^T\mathbf v=4-2+6=8\\\mathbf u\mathbf v^T=\begin{pmatrix}4&-1&2\\8&-2&4\\12&-3&6\end{pmatrix}\end{gathered}$$
The trace of the outer product is the inner product.
- **What doesn't carry over from numbers:** $AB=O$ can happen with $A\ne O$ and $B\ne O$, and even $A^2=O$ with $A\ne O$:
$$\begin{gathered}\begin{pmatrix}1&1\\1&1\end{pmatrix}\begin{pmatrix}1&-1\\-1&1\end{pmatrix}=O\\\begin{pmatrix}0&1\\0&0\end{pmatrix}^2=O\end{gathered}$$
So a factor can't be cancelled: $AB=AC$ doesn't give $B=C$. And since the order matters, $(A+B)^2=A^2+AB+BA+B^2$, which is $A^2+2AB+B^2$ only when $AB=BA$.
- **Powers:** $A^2=AA$, $A^3=A^2A$, … for a square $A$, with $A^rA^s=A^{r+s}$ and $(A^r)^s=A^{rs}$; but $(AB)^2=ABAB$, not $A^2B^2$. A diagonal matrix is raised to a power entry by entry: $\operatorname{diag}(2,-1)^3=\operatorname{diag}(8,-1)$.`,
    watch: R`
- Matrices of different sizes can't be added, subtracted or equal: $A+B$ for a $2\times3$ and a $3\times2$ matrix is not defined. Don't fill the gaps with zeros.
- $a_{ij}$ is row $i$, column $j$: $a_{23}$ is in the second row and the third column, not the other way round.
- $rA$ multiplies every entry of $A$ by $r$, not just one row or one column.
- In $2A-3B$ the minus goes to every entry of $3B$: a negative $b_{ij}$ turns into a plus, as in $2\cdot1-3\cdot(-1)=2+3$.
- Check the sizes before you multiply: in $(m\times n)(n\times p)$ the inner numbers must match, and the outer ones give the size of the result.
- $(AB)_{ij}$ is a row times a column, not $a_{ij}b_{ij}$: matrices are not multiplied entry by entry.
- For every product of two matrices, test both orders and the squares: $AB$ and $BA$ are different matrices, or one of them isn't defined.
- $A^2$ needs a square matrix: a $1\times3$ row times itself is not defined.
- $(AB)^T=B^TA^T$: the order reverses.
- $AB=O$ doesn't mean $A=O$ or $B=O$, and $A^2=O$ doesn't mean $A=O$: so never cancel a matrix from $AB=AC$.
- $(A+B)^2=A^2+AB+BA+B^2$: the middle is $2AB$ only when $AB=BA$.
- $\operatorname{tr}(AB)=\operatorname{tr}(BA)$, but $\operatorname{tr}(AB)$ is not $\operatorname{tr}A\cdot\operatorname{tr}B$ in general.
- $\mathbf u^T\mathbf v$ is a number and $\mathbf u\mathbf v^T$ a matrix: check the sizes, $(1\times n)(n\times1)$ or $(n\times1)(1\times n)$.`,
  },
  {
    id: 'u5', days: 'Part 2', tested: 'Quiz 12 · all 5 past papers · 3 earlier quizzes', added: DEC18,
    title: 'Complex matrices: Hermitian, orthogonal, unitary',
    intro: R`**On the tests:** Quiz 12 (a Hermitian conjugate, an orthogonal matrix with two unknowns, a Hermitian matrix's unknowns in two cases) and all five past papers (Hermitian conjugates, $A^TA$ and $A^*A$, a Hermitian matrix's unknowns and determinant, orthogonal and unitary matrices; the Christmas exam AY2025 also asks true or false: is a complex $2\times2$ regular, Hermitian, unitary?). Three earlier years' quizzes ask it too: AY2025 Quiz 12 and AY2024 Quiz 8 (a Hermitian conjugate, an orthogonal $2\times2$ or $3\times3$ with unknowns, and a Hermitian matrix's unknowns) and AY2024 Quiz 9 (why a Hermitian matrix's determinant is real). **Master:** $A^*$ (conjugate, then transpose), and the entry-by-entry equations that make a matrix Hermitian or orthogonal. From Class 38 (30 Nov: symmetric, alternating, orthogonal and Hermitian matrices, as its word list names them), the quizzes, the past papers and the textbook.`,
    ideas: R`
- **The conjugate** of $z=a+bi$ is $\bar z=a-bi$: only the sign of the imaginary part changes, so $\overline{2-3i}=2+3i$, $\bar i=-i$ and $\bar 5=5$. And $z\bar z=a^2+b^2=|z|^2$, a real number. $\bar A$ conjugates every entry of $A$.
- **The Hermitian conjugate** $A^*$: conjugate every entry and transpose (in either order), $A^*=\bar A^{\,T}$, so $(A^*)_{ij}=\overline{a_{ji}}$. An $m\times n$ matrix gives an $n\times m$ one, and for a real matrix $A^*=A^T$.
$$\begin{gathered}A=\begin{pmatrix}2+i&-1\\3i&4\\1-i&-2i\end{pmatrix}\\A^*=\begin{pmatrix}2-i&-3i&1+i\\-1&4&2i\end{pmatrix}\end{gathered}$$
- **Its rules** are those of the transpose, with the conjugate of a number in front:
$$\begin{aligned}(A^*)^*&=A\\(A+B)^*&=A^*+B^*\\(kA)^*&=\bar k\,A^*\\(AB)^*&=B^*A^*\end{aligned}$$
- **$A^TA$ and $A^*A$:** both are $n\times n$ for an $m\times n$ matrix $A$, but for complex entries they differ. In $A^*A$ each column meets the conjugate of a column, so its diagonal entries are sums of $|a_{ij}|^2$, real and never negative, and $(A^*A)^*=A^*A$: it is Hermitian. In the same way $AA^T$ and $A^TA$ are always symmetric.
- **Symmetric and Hermitian:** a square matrix is **symmetric** when $A^T=A$ ($a_{ji}=a_{ij}$) and **Hermitian** when $A^*=A$:
$$a_{ji}=\overline{a_{ij}}\ \text{ for all } i,j$$
So the diagonal of a Hermitian matrix is real, and each entry below it is the conjugate of its mirror image above. A real Hermitian matrix is symmetric.
$$H=\begin{pmatrix}2&1-i&3i\\1+i&-1&4\\-3i&4&0\end{pmatrix}$$
- **Unknowns in a Hermitian matrix:** with real unknowns, set the imaginary part of each diagonal entry to $0$ and, for each pair of mirror entries, $h_{ji}=\overline{h_{ij}}$: real parts equal, imaginary parts opposite. Solve. When an equation is a product, such as $p(q-1)=0$, split it into cases and finish each one. For example, with real $p$, $q$, $r$,
$$H=\begin{pmatrix}q+r&p+qi\\pq+ri&2+(p+r)i\end{pmatrix}$$
is Hermitian exactly when $p+r=0$ (the corner is real), $pq=p$ and $r=-q$ (the mirror pair). So $p=q$ and $p(p-1)=0$:
$$\begin{gathered}p=0:\ H=\begin{pmatrix}0&0\\0&2\end{pmatrix}\\p=1:\ H=\begin{pmatrix}0&1+i\\1-i&2\end{pmatrix}\end{gathered}$$
- **Orthogonal matrices:** a real square $Q$ with $Q^TQ=I$, so $Q^{-1}=Q^T$ and $QQ^T=I$ too. Its columns have length $1$ and are at right angles to each other (each column dotted with itself gives $1$, with another $0$), $|Q|=\pm1$, and $Q$ keeps lengths: $|Q\mathbf x|=|\mathbf x|$. For example,
$$\begin{gathered}Q=\frac{1}{5}\begin{pmatrix}3&-4\\4&3\end{pmatrix}\\Q^TQ=\frac{1}{25}\begin{pmatrix}25&0\\0&25\end{pmatrix}=I\end{gathered}$$
To find unknowns in $Q$, calculate $Q^TQ$ with the letters and set it equal to $I$, entry by entry.
- **Unitary matrices:** the complex version, $U^*U=I$, so $U^{-1}=U^*$. Its columns have $\sum|u_{ij}|^2=1$, and $|\det U|=1$. A real unitary matrix is orthogonal. For example,
$$U=\frac{1}{\sqrt2}\begin{pmatrix}1&i\\i&1\end{pmatrix},\quad U^*=\frac{1}{\sqrt2}\begin{pmatrix}1&-i\\-i&1\end{pmatrix}$$
and $U^*U=\frac{1}{2}\begin{pmatrix}2&0\\0&2\end{pmatrix}=I$.
- **Determinants:** $|A^T|=|A|$ and $|A^*|=\overline{|A|}$. So a Hermitian $H$ has $|H|=|H^*|=\overline{|H|}$: its determinant is a real number. The usual rules hold too, such as $|kH|=k^n|H|$ and $|H^2|=|H|^2$ for an $n\times n$ $H$.
- **What stays Hermitian:** if $H$ and $K$ are Hermitian, so are $H+K$, $kH$ for a real $k$, and $H^2$, since $(H^2)^*=H^*H^*=H^2$. But $(iH)^*=-iH^*=-iH$, so $iH$ is not Hermitian (unless $H=O$).
- **Alternating (skew-symmetric) matrices:** $A^T=-A$, that is $a_{ji}=-a_{ij}$, so every diagonal entry is $0$ ($a_{ii}=-a_{ii}$). Every square matrix is a symmetric matrix plus an alternating one:
$$A=\frac{1}{2}(A+A^T)+\frac{1}{2}(A-A^T)$$
For example,
$$\begin{pmatrix}1&4\\2&3\end{pmatrix}=\begin{pmatrix}1&3\\3&3\end{pmatrix}+\begin{pmatrix}0&1\\-1&0\end{pmatrix}$$
- **A $3\times3$ orthogonal matrix:** each column has length $1$ and any two columns have the dot product $0$. For
$$Q=\frac{1}{3}\begin{pmatrix}1&2&2\\2&1&-2\\2&-2&1\end{pmatrix}$$
the columns give $\frac{1+4+4}{9}=1$ and $\frac{2+2-4}{9}=0$ and so on, so $Q^{-1}=Q^T$, and $Q\mathbf x=\mathbf b$ is solved by $\mathbf x=Q^T\mathbf b$.
- **Two "adjoints":** the class's word list calls $A^*$ the **adjoint matrix** (随伴行列), while the textbook calls $\operatorname{adj}A$ of Part 4, the transposed matrix of cofactors, the "adjoint of $A$". They are different matrices: $A^*$ is a conjugate transpose, $\operatorname{adj}A$ is built from cofactors.`,
    watch: R`
- $A^*$ takes both steps: conjugate every entry and transpose. An $m\times n$ matrix gives an $n\times m$ one, so $A^*$ of a $3\times2$ matrix is $2\times3$.
- The conjugate changes only the sign of the imaginary part: $\overline{-2+i}=-2-i$, not $2-i$; a real entry stays as it is.
- Hermitian is not symmetric when the entries are complex: below the diagonal comes the conjugate of the mirror entry, and the diagonal must be real.
- One complex equation is two real ones: the real parts are equal and the imaginary parts are equal.
- $p(q-1)=0$ means $p=0$ or $q=1$: finish both cases, and check each answer in every equation.
- $(AB)^*=B^*A^*$ and $(kA)^*=\bar kA^*$: the order reverses, and $(iA)^*=-iA^*$.
- For an orthogonal matrix calculate $Q^TQ$ (or $QQ^T$), not $Q^2$; for a unitary one $U^*U$, not $U^TU$.
- The diagonal of $A^*A$ holds sums of $|z|^2=a^2+b^2$, never $z^2$: $|1+2i|^2=5$, while $(1+2i)^2=-3+4i$.
- A determinant of $\pm1$ doesn't make a matrix unitary: check $U^*U=I$. And $|kH|=k^n|H|$, not $k|H|$.
- An alternating matrix has $0$ on its diagonal and $a_{ji}=-a_{ij}$; a symmetric one has $a_{ji}=a_{ij}$.
- "Adjoint" can mean $A^*$ or $\operatorname{adj}A$: go by the definition the question gives.`,
  },
  {
    id: 'u2', days: 'Part 3', tested: 'Quizzes 13–16 · all 5 past papers · 5 earlier quizzes', added: DEC18,
    title: 'Determinants',
    intro: R`**On every test:** Quizzes 13, 14, 15 and 16 and all five past papers (every determinant of a set of matrices, one of them complex; $|kA|$, $|AB|$, $|A^{-1}|$ and $|A^T|$ from $|A|$ and $|B|$ alone; $4\times4$, $5\times5$, $6\times6$ and $n\times n$ determinants, some with a constant or a letter, three times a $6\times6$ with a cyclic pattern; a block triangle, and the block trick once two rows and the same two columns are switched; a Vandermonde determinant), and Quiz 11 finds a volume. Five earlier years' quizzes ask determinants too: six of them in each of AY2025 Quiz 13 and AY2024 Quiz 9; a block triangle and a $4\times4$ in AY2025 Quiz 14 and AY2024 Quiz 10, with rules from $|A|$ and $|B|$ in the first and a pattern of any size in the second; a block diagonal matrix and Vandermonde in AY2024 Quiz 12. AY2024 Quiz 7 finds a volume, as Quiz 11 does. **Master:** look for a zero, a triangle or blocks first, then expand along the line with the most zeros, or row reduce. From Classes 41–46 (4–14 Dec), with the class's tricks: triangles, block triangles, the block trick and swaps, and the definition by permutations of Classes 41 and 43.`,
    ideas: R`
- **The determinant** of a square matrix $A$, written $|A|$ or $\det A$, is one number; a matrix that isn't square has none. For a $2\times2$ matrix it is $ad-bc$. For a $3\times3$ matrix, expand along row 1 with the signs $+,-,+$, each entry times the $2\times2$ determinant left when its row and column are crossed out:
$$\begin{aligned}|A|&=a_{11}\begin{vmatrix}a_{22}&a_{23}\\a_{32}&a_{33}\end{vmatrix}-a_{12}\begin{vmatrix}a_{21}&a_{23}\\a_{31}&a_{33}\end{vmatrix}\\&\quad+a_{13}\begin{vmatrix}a_{21}&a_{22}\\a_{31}&a_{32}\end{vmatrix}\end{aligned}$$
- **The definition (the class's "big formula"):** $|A|$ is a sum with one term for each permutation $\sigma$ of $1,2,\dots,n$, each term a product of one entry from every row and every column:
$$|A|=\sum_{\sigma}\operatorname{sgn}(\sigma)\,a_{1\sigma(1)}a_{2\sigma(2)}\cdots a_{n\sigma(n)}$$
There are $n!$ terms: $2$, $6$, $24$, $120$ for $n=2,3,4,5$. $\operatorname{sgn}(\sigma)$ is $+1$ for an **even** permutation and $-1$ for an **odd** one: count the pairs out of order (inversions) in $\big(\sigma(1),\dots,\sigma(n)\big)$. For example, $a_{12}a_{23}a_{31}$ has the column numbers $(2,3,1)$, with $2$ inversions ($2>1$, $3>1$): even, so it comes with $+$; $a_{13}a_{22}a_{31}$ has $(3,2,1)$, with $3$: odd, so $-$. With so many terms the definition is for small $n$; for bigger matrices use expansion and row operations.
- **Sarrus' rule ($3\times3$ only):** the six terms are the three diagonals down to the right, with $+$, and the three down to the left, with $-$:
$$\begin{aligned}|A|&=a_{11}a_{22}a_{33}+a_{12}a_{23}a_{31}\\&\quad+a_{13}a_{21}a_{32}-a_{13}a_{22}a_{31}\\&\quad-a_{11}a_{23}a_{32}-a_{12}a_{21}a_{33}\end{aligned}$$
For example, $\begin{vmatrix}1&2&0\\3&1&2\\1&-1&1\end{vmatrix}=1+4+0-0+2-6=1$.
- **Minors and cofactors:** the minor $M_{ij}$ is the determinant left when row $i$ and column $j$ are deleted, and the cofactor is $C_{ij}=(-1)^{i+j}M_{ij}$ (the class writes it $\tilde a_{ij}$). The signs $(-1)^{i+j}$ make a checkerboard that starts with $+$ in the top left corner:
$$\begin{pmatrix}+&-&+&\cdots\\-&+&-&\cdots\\+&-&+&\cdots\\\vdots&\vdots&\vdots&\ddots\end{pmatrix}$$
- **Cofactor expansion:** $|A|$ is the sum of the entries of any one row, or any one column, each times its cofactor:
$$|A|=\sum_{j=1}^{n}a_{ij}C_{ij}=\sum_{i=1}^{n}a_{ij}C_{ij}$$
Every row and every column gives the same number, so pick the one with the most zeros. If it has only one entry that isn't $0$, the determinant is that entry times its cofactor, and the size drops by one; repeat until the matrix is small.
- **Another row's cofactors give $0$:** a row times the cofactors of a different row adds up to $0$, since that is the expansion of a matrix with two equal rows:
$$\sum_{j=1}^{n}a_{kj}C_{ij}=0\quad(k\ne i)$$
This is why the cofactors give the inverse (Part 4).
- **Triangular matrices:** when every entry below the main diagonal is $0$ (upper triangular), or every entry above it (lower triangular), the determinant is the product of the diagonal entries. So $|I|=1$, and $\begin{vmatrix}3&1&5\\0&-2&4\\0&0&1\end{vmatrix}=3\cdot(-2)\cdot1=-6$. A triangle on the other diagonal is not the same: reversing the order of the rows turns it into an ordinary triangle, with a sign for the swaps.
- **Row operations:** swapping two rows changes the sign of the determinant; multiplying one row by $k$ multiplies the determinant by $k$ (so a common factor of a row can be taken out in front); adding a multiple of one row to another doesn't change it. The same holds for columns. To evaluate a big determinant, clear a column under a $1$ with the third operation (no change), then expand along that column, or reduce all the way to a triangle, counting the swaps and the factors.
- **When it is $0$:** a row or column of zeros, two equal rows (or columns), or one row a multiple of another give $|A|=0$: one row operation makes a row of zeros. This works for complex entries too: if row 3 is $i$ times row 1, then row 3 $-\,i\times$ row 1 is zero. Look for this before expanding a big determinant.
- **Block triangles:** when the diagonal blocks $A$ and $D$ are square and the block above or below them is all zeros, the determinant is the product of the blocks' determinants; the other block doesn't matter:
$$\begin{vmatrix}A&B\\O&D\end{vmatrix}=\begin{vmatrix}A&O\\C&D\end{vmatrix}=|A||D|$$
The same goes for more blocks down the diagonal. In the class example the blocks are $1\times1$, $3\times3$ and $2\times2$:
$$\begin{aligned}&\begin{vmatrix}2&0&0&0&0&0\\4&1&3&2&0&0\\3&1&5&1&0&0\\6&1&2&3&0&0\\7&9&4&5&6&2\\2&8&1&6&5&1\end{vmatrix}\\&=2\cdot\begin{vmatrix}1&3&2\\1&5&1\\1&2&3\end{vmatrix}\cdot\begin{vmatrix}6&2\\5&1\end{vmatrix}\\&=2\cdot1\cdot(-4)=-8\end{aligned}$$
- **The block trick:** for square blocks $A$ and $B$ of one size,
$$\begin{vmatrix}A&B\\B&A\end{vmatrix}=|A+B|\,|A-B|$$
Add the lower block row to the upper one, then subtract the left block column from the right one: the matrix becomes a block triangle with $A+B$ and $A-B$ on its diagonal. Look for it in $4\times4$ and $6\times6$ determinants.
- **Swaps to reveal it:** each swap of two rows, or of two columns, changes the sign, so a column swap together with the same row swap changes nothing. In the class example, swapping columns 3 and 4 and then rows 3 and 4 shows the pattern, with $A=\begin{pmatrix}2&3\\3&5\end{pmatrix}$ and $B=\begin{pmatrix}6&-1\\-1&2\end{pmatrix}$:
$$\begin{aligned}&\begin{vmatrix}2&3&-1&6\\3&5&2&-1\\-1&2&5&3\\6&-1&3&2\end{vmatrix}\\&=\begin{vmatrix}2&3&6&-1\\3&5&-1&2\\6&-1&2&3\\-1&2&3&5\end{vmatrix}\\&=\begin{vmatrix}8&2\\2&7\end{vmatrix}\begin{vmatrix}-4&4\\4&3\end{vmatrix}\\&=52\cdot(-28)=-1456\end{aligned}$$
- **Patterns in an $n\times n$:** when each row repeats the row above it and then changes, subtract each row from the one below it, starting at the bottom, and a triangle appears. For the entries $\min(i,j)$:
$$\begin{aligned}&\begin{vmatrix}1&1&1&1\\1&2&2&2\\1&2&3&3\\1&2&3&4\end{vmatrix}\\&=\begin{vmatrix}1&1&1&1\\0&1&1&1\\0&0&1&1\\0&0&0&1\end{vmatrix}=1\end{aligned}$$
In the same way, the entries $s_{\min(i,j)}$ give $s_1(s_2-s_1)(s_3-s_2)\cdots(s_n-s_{n-1})$. When the rows differ only on the diagonal, subtract one row from all the others, after switching two columns if that is what leaves a triangle (each switch changes the sign); Quiz 16 asked for that.
- **A determinant with a constant:** keep the letter through the row operations, take out a common factor of a row when one appears, and factor the result. The values that make it $0$ are the ones with no inverse (Part 4) and no unique roots (Part 7).
- **Vandermonde determinants** (on a final): the rows $1,x,x^2,\dots$ give the product of the differences,
$$\begin{vmatrix}1&a&a^2\\1&b&b^2\\1&c&c^2\end{vmatrix}=(b-a)(c-a)(c-b)$$
(row 2 $-$ row 1 and row 3 $-$ row 1 leave the factors $b-a$ and $c-a$ to take out), and for $n$ numbers the product of all $x_j-x_i$ with $i<j$. It is $0$ exactly when two of the numbers are equal.
- **Products, transposes, conjugates and inverses:** for $n\times n$ matrices $A$ and $B$,
$$\begin{gathered}|AB|=|A||B|,\qquad|A^T|=|A|\\|A^*|=\overline{|A|},\qquad|kA|=k^n|A|\\|A^{-1}|=\frac{1}{|A|}\end{gathered}$$
So $|B|=\frac{|AB|}{|A|}$ can be found from $|AB|$ when $AB$ is easier to evaluate, for example triangular.
- **Volume:** for three vectors in space, the scalar triple product $\mathbf a\cdot(\mathbf b\times\mathbf c)$ is the $3\times3$ determinant with rows $\mathbf a$, $\mathbf b$ and $\mathbf c$:
$$\begin{aligned}\mathbf a\cdot(\mathbf b\times\mathbf c)&=a_1(b_2c_3-b_3c_2)\\&\quad-a_2(b_1c_3-b_3c_1)\\&\quad+a_3(b_1c_2-b_2c_1)\end{aligned}$$
Its absolute value is the volume of the parallelepiped with the edges $\mathbf a$, $\mathbf b$ and $\mathbf c$, and it is $0$ exactly when the three vectors lie in one plane.
$$V=|\mathbf a\cdot(\mathbf b\times\mathbf c)|$$
- **Invertible matrices:** $A$ has an inverse exactly when $|A|\ne0$ (Part 4).`,
    watch: R`
- Each cofactor carries the sign of its place, $(-1)^{i+j}$, whatever the sign of the entry: along row 2 of a $3\times3$ the signs are $-,+,-$.
- A row times the cofactors of another row gives $0$, not $|A|$: expand with one line's entries and that line's own cofactors.
- A row swap changes the sign: count the swaps you make while reducing.
- Multiplying a row by $k$ to avoid fractions multiplies the determinant by $k$: divide it back out at the end.
- $|kA|=k^n|A|$, not $k|A|$: every one of the $n$ rows is multiplied by $k$. And $|A^*|$ is the conjugate of $|A|$.
- $|A+B|$ is not $|A|+|B|$ in general; only products split: $|AB|=|A||B|$.
- Zeros above the other diagonal (from the top right to the bottom left) don't make a triangular matrix: reverse the rows first, with the sign of the swaps.
- The block trick needs $A$ and $B$ in the top block row and $B$ and $A$ in the bottom one, square blocks of one size. A block triangle needs square diagonal blocks and a block of zeros beside them.
- The rule of Sarrus (the six diagonal products) works only for $3\times3$ determinants: a $4\times4$ needs expansion or row operations.
- A matrix that isn't square has no determinant: when asked for every determinant, say so instead of writing $0$.
- The sign of a term in the definition comes from its permutation (the column numbers, with the rows in order), not from the signs of the entries.
- A $4\times4$ determinant has $4!=24$ terms in the definition, not $16$.`,
  },
  {
    id: 'u6', days: 'Part 4', tested: 'Quizzes 12, 13 & 17 · all 5 past papers · 5 earlier quizzes', added: DEC18,
    title: 'Inverses',
    intro: R`**On the tests:** Quizzes 12 and 13 (a $2\times2$ inverse), Quiz 17 (a $3\times3$ by cofactors) and all five past papers (every inverse of a set of matrices: a $3\times3$ by hand, a complex $2\times2$, once through $LDU$, Part 8). Part 6 needs an inverse too. Five earlier years' quizzes ask inverses: a $2\times2$ in AY2025 Quiz 12 and AY2024 Quiz 8, a $3\times3$ by cofactors and a triangular $4\times4$ in AY2025 Quiz 15 and AY2024 Quiz 11, and a block diagonal one and one through $LDU$ in AY2024 Quiz 12. **Master:** which inverses exist, the $2\times2$ formula, one $3\times3$ method, and the check $AA^{-1}=I$. The $2\times2$ inverse is from Class 38 (30 Nov); the $3\times3$ methods use the cofactors of Part 3. Classes 49 and 50 (18 and 21 Dec) teach the cofactor matrix and the adjugate, and elementary matrices (the textbook's 2.3 and 1.5).`,
    ideas: R`
- **Which inverses exist:** a square matrix $A$ is **invertible** (nonsingular) when some matrix $B$ of its size has $AB=BA=I$. There is only one such $B$, written $A^{-1}$, and it exists exactly when $|A|\ne0$:
$$AA^{-1}=A^{-1}A=I$$
For every inverse of a set of matrices, drop the matrices that aren't square, then find $|A|$ of the others: $|A|=0$ means no inverse (the matrix is **singular**).
- **The $2\times2$ inverse:** $\mathord{A=\begin{pmatrix}a&b\\c&d\end{pmatrix}}$ is invertible exactly when its determinant $ad-bc$ is not $0$, and then
$$A^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}$$
Swap the two entries on the main diagonal, change the signs of the other two, and divide by $ad-bc$. For example, $4\cdot2-3\cdot2=2$, so
$$\begin{aligned}\begin{pmatrix}4&3\\2&2\end{pmatrix}^{-1}&=\frac{1}{2}\begin{pmatrix}2&-3\\-2&4\end{pmatrix}\\[4pt]&=\begin{pmatrix}1&-\frac{3}{2}\\-1&2\end{pmatrix}\end{aligned}$$
- **A $3\times3$ by cofactors:** with the cofactors $C_{ij}$ of Part 3,
$$A^{-1}=\frac{1}{|A|}\operatorname{adj}A,\qquad(\operatorname{adj}A)_{ij}=C_{ji}$$
The **adjugate** $\operatorname{adj}A$ is the matrix of cofactors, transposed. Find $|A|$, the nine cofactors with their signs, transpose, and divide by $|A|$. It works because a row times its own cofactors gives $|A|$ and times another row's gives $0$, so $A\operatorname{adj}A=|A|I$. For example,
$$A=\begin{pmatrix}1&2&0\\0&1&1\\1&0&2\end{pmatrix},\quad|A|=4$$
has the cofactors $2,1,-1$ (row 1), $-4,2,2$ (row 2) and $2,-1,1$ (row 3), so
$$\begin{gathered}\operatorname{adj}A=\begin{pmatrix}2&-4&2\\1&2&-1\\-1&2&1\end{pmatrix}\\A^{-1}=\frac{1}{4}\operatorname{adj}A\end{gathered}$$
- **A $3\times3$ by row reduction:** write $A$ and $I$ side by side and row reduce until the left half is $I$; the right half is then $A^{-1}$:
$$(A\mid I)\ \longrightarrow\ (I\mid A^{-1})$$
Every row operation acts on both halves. If a row of zeros appears on the left, $A$ has no inverse.
- **Check:** multiply back, $AA^{-1}=I$. One row of the product is often enough to catch a slip.
- **Rules for inverses:** for invertible matrices $A$ and $B$ of one size and a number $k\ne0$,
$$\begin{aligned}(AB)^{-1}&=B^{-1}A^{-1}\\(A^{-1})^{-1}&=A\\(kA)^{-1}&=\frac{1}{k}A^{-1}\\(A^T)^{-1}&=(A^{-1})^T\end{aligned}$$
The order reverses. Multiplying shows why:
$$\begin{aligned}(AB)(B^{-1}A^{-1})&=A(BB^{-1})A^{-1}\\&=AA^{-1}=I\end{aligned}$$
- **Inverses for free:** a diagonal matrix with no $0$ on its diagonal has the reciprocals on the diagonal of its inverse; an orthogonal matrix has $Q^{-1}=Q^T$, and a unitary one $U^{-1}=U^*$ (Part 2).
- **Solving with the inverse:** if $A$ is invertible, $A\mathbf x=\mathbf b$ has exactly one solution, $\mathbf x=A^{-1}\mathbf b$: multiply both sides by $A^{-1}$ on the left. In the same way $AX=B$ gives $X=A^{-1}B$, but $XA=B$ gives $X=BA^{-1}$. There is no dividing by a matrix, and the side matters.
- **Names:** an invertible matrix is also called **regular** or nonsingular. The class calls the matrix of the cofactors, as they stand, the **cofactor matrix** $\tilde A$, and its transpose the **adjugate**, $\operatorname{adj}A=\tilde A^T$. For a $2\times2$:
$$\begin{gathered}\tilde A=\begin{pmatrix}d&-c\\-b&a\end{pmatrix},\quad\operatorname{adj}A=\begin{pmatrix}d&-b\\-c&a\end{pmatrix}\\A^{-1}=\frac{1}{ad-bc}\operatorname{adj}A\end{gathered}$$
- **Elementary matrices:** doing one row operation to $I$ gives an **elementary matrix** $E$, and $EA$ is $A$ with that row operation done. There are three kinds: a swap of two rows (a **permutation matrix**), a row times a number $k\ne0$, and a row plus $c$ times another (an **elimination matrix**). Each is invertible, and its inverse undoes the operation. For example, row 2 $-\,2\times$ row 1 on a $3\times3$, and row 2 $+\,2\times$ row 1 to undo it:
$$\begin{gathered}E=\begin{pmatrix}1&0&0\\-2&1&0\\0&0&1\end{pmatrix}\\E^{-1}=\begin{pmatrix}1&0&0\\2&1&0\\0&0&1\end{pmatrix}\end{gathered}$$
Row reducing $A$ to $I$ is $E_k\cdots E_2E_1A=I$, so $A^{-1}=E_k\cdots E_2E_1$: that is why $(A\mid I)\to(I\mid A^{-1})$ works, and why $A$ is invertible exactly when it is a product of elementary matrices. Their determinants are $-1$, $k$ and $1$.
- **By column operations:** $AE$ does a column operation on $A$. Write $A$ above $I$ and use column operations until the top is $I$; the bottom is then $A^{-1}$:
$$\begin{pmatrix}A\\I\end{pmatrix}\longrightarrow\begin{pmatrix}I\\A^{-1}\end{pmatrix}$$
Use rows only or columns only in one calculation, never both.`,
    watch: R`
- A matrix that isn't square, or has $|A|=0$, has no inverse: say so instead of forcing one.
- In the $2\times2$ inverse, swap $a$ and $d$ but only change the signs of $b$ and $c$, then divide by $ad-bc$. If $ad-bc=0$, there is no inverse.
- $\operatorname{adj}A$ is the transpose of the matrix of cofactors: the cofactor $C_{ij}$ goes to row $j$, column $i$.
- Every cofactor carries its sign $(-1)^{i+j}$, and the whole adjugate is divided by $|A|$ at the end.
- In row reduction, do each operation on both halves of $(A\mid I)$, and never swap columns.
- $(AB)^{-1}=B^{-1}A^{-1}$: the order reverses, and $A^{-1}B^{-1}$ is usually a different matrix.
- There is no $\frac{B}{A}$ for matrices: $AX=B$ gives $X=A^{-1}B$, and $XA=B$ gives $X=BA^{-1}$.
- Keep the entries exact, $\frac{3}{2}$ and not $1.5$, and multiply back to check.
- An elementary matrix on the left, $EA$, acts on the rows; on the right, $AE$, on the columns.
- The inverse of "row 2 $-\,2\times$ row 1" is "row 2 $+\,2\times$ row 1": it undoes the operation.
- The cofactor matrix $\tilde A$ is not yet the adjugate: transpose it.`,
  },
  {
    id: 'u7', days: 'Part 5', tested: 'Quiz 13', added: DEC18,
    title: 'The Cayley–Hamilton theorem',
    intro: R`**On the tests:** Quiz 13 (an inverse, the Cayley–Hamilton equation, and a polynomial in $A$ reduced with it); no past paper or earlier year's quiz asks it, though the class's exercises in advance to Class 40 reduce a polynomial with it. **Master:** the equation's two numbers, the sum of the diagonal and $|A|$, and the remainder of a division. From Class 40 (3 Dec).`,
    ideas: R`
- **Polynomials in a matrix:** for $p(x)=a_0+a_1x+\dots+a_mx^m$ and a square $A$,
$$p(A)=a_0I+a_1A+\dots+a_mA^m$$
The constant term becomes $a_0I$: $p(x)=x^2-2x+3$ gives $p(A)=A^2-2A+3I$.
- **The Cayley–Hamilton theorem:** every $\mathord{A=\begin{pmatrix}a&b\\c&d\end{pmatrix}}$ satisfies
$$A^2-(a+d)A+(ad-bc)I=O$$
$a+d$ is the sum of the diagonal (the trace) and $ad-bc=|A|$. For $\mathord{A=\begin{pmatrix}4&1\\2&3\end{pmatrix}}$ it reads $A^2-7A+10I=O$.
- **Powers:** it turns $A^2$ into $(a+d)A-(ad-bc)I$, so $A^3=A\cdot A^2$, $A^4$ and every higher power come down to $rA+sI$: replace $A^2$ each time it appears.
- **Polynomials:** divide $p(x)$ by $x^2-(a+d)x+(ad-bc)$; the bracket becomes $O$ at $A$, and only the remainder is left:
$$\begin{aligned}p(x)&=q(x)\big(x^2-(a+d)x+(ad-bc)\big)\\&\quad+r(x)\\p(A)&=r(A)\end{aligned}$$
- **The inverse:** when $ad-bc\ne0$, the equation gives $A\big((a+d)I-A\big)=(ad-bc)I$, so
$$A^{-1}=\frac{1}{ad-bc}\big((a+d)I-A\big)$$
the $2\times2$ formula again.
- **When $A^2=O$:** the theorem gives $A^2=(a+d)A-(ad-bc)I$, so a $2\times2$ matrix has $A^2=O$ exactly when $a+d=0$ and $ad-bc=0$. So $\mathord{\begin{pmatrix}3&9\\-1&-3\end{pmatrix}}$ squares to $O$ without being $O$ ($3-3=0$ and $-9+9=0$). To find unknowns that make $A^2=O$, solve those two equations, or multiply out $A^2$ and set every entry to $0$.`,
    watch: R`
- In the Cayley–Hamilton equation the last term is $+(ad-bc)I$ with the sign of $ad-bc$ inside: when $ad-bc=-4$ the equation is $A^2-(a+d)A-4I=O$. And the constant is a multiple of $I$, never a bare number.
- To find $p(A)$ with the theorem, divide $p(x)$ and keep the remainder: don't drop terms of $p$ or put numbers in for $A$.
- In $p(A)$ the constant term is a multiple of $I$: $A^2-2A+3$ means $A^2-2A+3I$.
- $A^2=O$ doesn't mean $A=O$: for a $2\times2$ it means $a+d=0$ and $ad-bc=0$.`,
  },
  {
    id: 'u8', days: 'Part 6', tested: 'Quiz 12 · 3 past papers · 2 earlier quizzes', added: DEC18,
    title: 'Linear transformations',
    intro: R`**On the tests:** Quiz 12 (a map of the plane from two points, with unknown coordinates), the Christmas exams AY2024 and AY2025 (the same, the point that moves to a given one, and a rotation; on AY2025 also the area of the triangle on the two points) and the AY2022 final (a map of space from three points, orthogonal). Two earlier years' quizzes ask it: AY2025 Quiz 12, as Quiz 12, and AY2024 Quiz 8 (the matrix, the image of a point, a preimage, and a rotation through $30^\circ$). **Master:** linearity on combinations of points, $A=M'M^{-1}$, and the rotation matrix. From Class 39 (1 Dec), with its rotation by a complex number and the addition theorem.`,
    ideas: R`
- **Linear transformations:** $f$ is **linear** when, for all vectors $\mathbf u$, $\mathbf v$ and numbers $k$,
$$\begin{aligned}f(\mathbf u+\mathbf v)&=f(\mathbf u)+f(\mathbf v)\\f(k\mathbf u)&=kf(\mathbf u)\end{aligned}$$
So $f(k_1\mathbf u+k_2\mathbf v)=k_1f(\mathbf u)+k_2f(\mathbf v)$ and $f(\mathbf 0)=\mathbf 0$. A linear map of the plane is $f(\mathbf x)=A\mathbf x$ for one $2\times2$ matrix $A$, its **representation matrix** (standard matrix), with the points written as columns; in space $A$ is $3\times3$.
- **Images of combinations:** if $\overrightarrow{\mathrm{OR}}=k_1\overrightarrow{\mathrm{OP}}+k_2\overrightarrow{\mathrm{OQ}}$, then $\mathrm R'=k_1\mathrm P'+k_2\mathrm Q'$, with the same numbers. A third point given with its image therefore pins down unknown coordinates of $\mathrm P'$ or $\mathrm Q'$, one equation per coordinate.
- **The matrix from two points:** $A\mathrm P=\mathrm P'$ and $A\mathrm Q=\mathrm Q'$ together say $AM=M'$, with $M=(\mathrm P\ \mathrm Q)$ and $M'=(\mathrm P'\ \mathrm Q')$ (the points as columns). Multiply by $M^{-1}$ on the right:
$$A=M'M^{-1}$$
This needs $|M|\ne0$: $\mathrm P$ and $\mathrm Q$ not on one line through $\mathrm O$. In space, with three points, $A=(\mathrm P'\ \mathrm Q'\ \mathrm R')(\mathrm P\ \mathrm Q\ \mathrm R)^{-1}$. For example, $\mathrm P(1,1)\mapsto\mathrm P'(3,1)$ and $\mathrm Q(1,2)\mapsto\mathrm Q'(4,3)$ give
$$\begin{aligned}A&=\begin{pmatrix}3&4\\1&3\end{pmatrix}\begin{pmatrix}1&1\\1&2\end{pmatrix}^{-1}\\&=\begin{pmatrix}3&4\\1&3\end{pmatrix}\begin{pmatrix}2&-1\\-1&1\end{pmatrix}\\&=\begin{pmatrix}2&1\\-1&2\end{pmatrix}\end{aligned}$$
Check: $A\mathrm P=(2+1,\ -1+2)=(3,1)$. And $\mathrm R(1,0)=2\mathrm P-\mathrm Q$ goes to $2\mathrm P'-\mathrm Q'=(2,-1)$, the first column of $A$.
- **The point that moves to $\mathrm S'$:** solve $A\mathrm S=\mathrm S'$, so $\mathrm S=A^{-1}\mathrm S'$.
- **The standard matrix from a formula:** the columns of $A$ are the images of $\mathbf e_1=(1,0)$ and $\mathbf e_2=(0,1)$ (and of $\mathbf e_3$ in space):
$$A=\big(\,f(\mathbf e_1)\mid f(\mathbf e_2)\,\big)$$
Each row holds the coefficients of one line of the formula.
- **Rotation** about the origin through an angle $\theta$, anticlockwise:
$$R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}$$
A quarter turn, $\theta=\frac{\pi}{2}$, sends $(x,y)$ to $(-y,x)$, and $120^\circ$ has $\cos120^\circ=-\frac{1}{2}$ and $\sin120^\circ=\frac{\sqrt3}{2}$:
$$R_{120^\circ}=\frac{1}{2}\begin{pmatrix}-1&-\sqrt3\\\sqrt3&-1\end{pmatrix}$$
$R_\theta$ is orthogonal, and its inverse is the turn back, $R_{-\theta}=R_\theta^T$.
- **One map after another:** $f$ first and then the rotation is $R_\theta A$: the map applied first stands on the right.
- **Orthogonal maps keep lengths:** if $A^TA=I$, then $|A\mathbf x|=|\mathbf x|$. So the image of a segment $\mathrm{ST}$ has the same length: $\overrightarrow{\mathrm S'\mathrm T'}=A(\mathrm T-\mathrm S)$ and $|\mathrm S'\mathrm T'|=|\mathrm{ST}|$.
- **Rotation with scaling:** a complex number $a+bi=r(\cos\theta+i\sin\theta)$ multiplies the point $x+yi$ into a turn through $\theta$ and a stretch by $r=\sqrt{a^2+b^2}$. As a matrix:
$$\begin{gathered}\begin{pmatrix}a&-b\\b&a\end{pmatrix}=rR_\theta\\r=\sqrt{a^2+b^2},\quad\cos\theta=\frac{a}{r},\quad\sin\theta=\frac{b}{r}\end{gathered}$$
For example, $\mathord{\begin{pmatrix}1&-1\\1&1\end{pmatrix}}=\sqrt2R_{45^\circ}$.
- **Two rotations:** $R_\alpha R_\beta=R_{\alpha+\beta}$, and multiplying the matrices out gives exactly the addition theorem:
$$\begin{aligned}\cos(\alpha+\beta)&=\cos\alpha\cos\beta-\sin\alpha\sin\beta\\\sin(\alpha+\beta)&=\sin\alpha\cos\beta+\cos\alpha\sin\beta\end{aligned}$$
So $R_\theta^{\,n}=R_{n\theta}$: for example $R_{120^\circ}^{\,3}=R_{360^\circ}=I$, and $(rR_\theta)^n=r^nR_{n\theta}$.`,
    watch: R`
- Write the points as columns: $(\mathrm P\ \mathrm Q)$ has the coordinates of $\mathrm P$ in its first column.
- $A=M'M^{-1}$, not $M^{-1}M'$: $AM=M'$ is solved by multiplying by $M^{-1}$ on the right.
- The image of a combination uses the same numbers: $\mathrm R=\mathrm P+2\mathrm Q$ goes to $\mathrm R'=\mathrm P'+2\mathrm Q'$. A linear map sends $\mathrm O$ to $\mathrm O$.
- $f(\mathbf e_1)$, $f(\mathbf e_2)$, … go into the standard matrix as columns, not rows.
- In the rotation matrix the minus sign is at the top right, $-\sin\theta$, for an anticlockwise turn; $\cos120^\circ=-\frac{1}{2}$ is negative.
- $f$ first and then the rotation is $R_\theta A$, not $AR_\theta$.
- Check the matrix at the end: $A\mathrm P=\mathrm P'$ and $A\mathrm Q=\mathrm Q'$.
- In $\begin{pmatrix}a&-b\\b&a\end{pmatrix}$ the scale is $r=\sqrt{a^2+b^2}$, not $a$: divide it out before reading the angle.
- $R_\theta^{\,n}=R_{n\theta}$: the angles add; don't raise each entry to the power $n$.`,
  },
  {
    id: 'u3', days: 'Part 7', tested: 'Quizzes 16 & 17 · all 5 past papers · 4 earlier quizzes', added: DEC18,
    title: 'Simultaneous linear equations',
    intro: R`**On every test:** Quizzes 16 and 17 and all five past papers (three equations in three unknowns by the sweeping-out method, with a parameter if the roots are indeterminate (Quiz 16), or by Cramer's rule (Quiz 17); four equations in four unknowns whose roots need two parameters (the Christmas exams AY2024 and AY2025); and in every final a system with a constant $a$: its matrix form, when the roots are unique or indeterminate (with a row echelon form), and the rank). Four earlier years' quizzes ask it: one system by Cramer's rule and again by the sweeping-out method in AY2025 Quiz 14 and AY2024 Quiz 10, and a system with unknown numbers $a$ and $b$ and three equations in four unknowns in AY2025 Quiz 15 and AY2024 Quiz 11. **Master:** row reduce $(A\mid\mathbf b)$, read the answer off the row echelon form, and split a constant into cases. From the class posts of Classes 47, 48 and 51 (the sweeping-out method, Cramer's rule, indeterminate roots), the past papers and the textbook (Anton, Elementary Linear Algebra, 1.1, 1.2 and 2.3); Quiz 16 shows that Class 47 calls Gauss–Jordan elimination the sweeping-out method.`,
    ideas: R`
- **Matrix form:** $m$ equations in $n$ unknowns are $A\mathbf x=\mathbf b$, with the $m\times n$ **coefficient matrix** $A$, the unknowns as a column $\mathbf x$ and the constants as a column $\mathbf b$. The **augmented matrix** $(A\mid\mathbf b)$ holds all of it. For example,
$$\begin{cases}x+y+z=2\\x+2y+3z=5\\2x+3y+4z=7\end{cases}$$
has the augmented matrix
$$\left(\begin{array}{ccc|c}1&1&1&2\\1&2&3&5\\2&3&4&7\end{array}\right)$$
- **Row operations** change the equations but not their roots: swap two rows, multiply a row by a number that isn't $0$, add a multiple of one row to another.
- **Gaussian elimination:** use the first row's leading entry (the **pivot**) to clear the column below it, then move one row down and one column right, and repeat. The result is a **row echelon form**: any zero rows at the bottom, and each row's leading entry to the right of the one above, with zeros below it. Then solve from the bottom up (back substitution). Going on until every leading entry is $1$, with zeros above and below it, gives the **reduced row echelon form**, from which the roots can be read directly; this is Gauss–Jordan elimination, which the class calls the **sweeping-out method**.
- **The example:** row 2 $-$ row 1, row 3 $-\,2\times$ row 1, then row 3 $-$ row 2:
$$\left(\begin{array}{ccc|c}1&1&1&2\\0&1&2&3\\0&0&0&0\end{array}\right)$$
Column 3 has no leading entry, so $z$ is free: $z=t$. Then $y=3-2t$ and $x=2-y-z=-1+t$, for any number $t$:
$$(x,y,z)=(-1+t,\ 3-2t,\ t)$$
- **Reading a row echelon form:** a row $(0\ \cdots\ 0\mid c)$ with $c\ne0$ says $0=c$: there are **no roots**. Otherwise each unknown whose column has a leading entry is found from the ones after it, and each unknown whose column has none is **free** and becomes a parameter. No free unknown: **one set of roots** (unique). One or more: **infinitely many** (indeterminate), written with parameters $t$, $s$, …. In the example, the constant $8$ in place of the last $7$ leaves the row $(0\ 0\ 0\mid1)$: no roots.
- **Rank:** the number of nonzero rows in a row echelon form, $\operatorname{rank}A$. It is at most the number of rows and at most the number of columns. With $n$ unknowns, the roots are unique when $\operatorname{rank}A=\operatorname{rank}(A\mid\mathbf b)=n$, indeterminate, with $n-\operatorname{rank}A$ parameters, when $\operatorname{rank}A=\operatorname{rank}(A\mid\mathbf b)<n$, and there are none when $\operatorname{rank}A<\operatorname{rank}(A\mid\mathbf b)$.
- **A square system with a constant:** $A\mathbf x=\mathbf b$ with $A$ square has unique roots exactly when $|A|\ne0$. With a constant $a$ in it, find $|A|$ as a polynomial in $a$ (Part 3): for every $a$ with $|A|\ne0$ the roots are unique; for each $a$ with $|A|=0$, put that value in and row reduce, to see whether there are no roots or infinitely many.
- **Check:** put the roots back into every equation, with the parameter left as a letter.
- **Cramer's rule:** for $n$ equations in $n$ unknowns with $|A|\ne0$, the unique roots are
$$x_i=\frac{|A_i|}{|A|}$$
where $A_i$ is $A$ with its column $i$ replaced by $\mathbf b$. For $2x+y=5$ and $x-3y=-1$:
$$\begin{gathered}|A|=\begin{vmatrix}2&1\\1&-3\end{vmatrix}=-7\\x=\frac{1}{-7}\begin{vmatrix}5&1\\-1&-3\end{vmatrix}=\frac{-14}{-7}=2\\y=\frac{1}{-7}\begin{vmatrix}2&5\\1&-1\end{vmatrix}=\frac{-7}{-7}=1\end{gathered}$$
When $|A|=0$ the rule doesn't apply: row reduce instead.
- **Homogeneous systems** $A\mathbf x=\mathbf 0$: $\mathbf x=\mathbf 0$ (the trivial root) always works, so they always have roots. They have other (non-trivial) roots exactly when $\operatorname{rank}A<n$; for a square $A$, when $|A|=0$. More unknowns than equations always leaves non-trivial roots.
- **The class's words:** the roots are **unique**, **indeterminate** (infinitely many) or **incompatible** (none); the number of parameters, $n-\operatorname{rank}A$, is the **degree of freedom**.`,
    watch: R`
- Every row operation acts on the whole row, the constant after the bar included.
- Don't divide by an expression that can be $0$, such as $a-2$: split into the cases $a=2$ and $a\ne2$.
- A zero row $(0\ \cdots\ 0\mid0)$ is harmless; $(0\ \cdots\ 0\mid c)$ with $c\ne0$ means no roots.
- The number of parameters is $n-\operatorname{rank}A$, the number of unknowns without a leading entry, not the number of zero rows.
- In a row echelon form each leading entry is to the right of the one above: keep reducing until it is.
- Write indeterminate roots with a letter for each free unknown, and check them in every equation.
- In Cramer's rule column $i$ of $A$ is replaced by $\mathbf b$ (not row $i$), and every $|A_i|$ is divided by the same $|A|$; with $|A|=0$ the rule can't be used.
- A homogeneous system always has the root $\mathbf 0$: the question is whether it has others.`,
  },
  {
    id: 'u9', days: 'Part 8', tested: 'Quiz 17 · 3 past finals · 1 earlier quiz', added: DEC21,
    title: 'LDU decomposition',
    intro: R`**On the tests:** Quiz 17 gives a $4\times4$ symmetric matrix as $A=LU$, with $L^{-1}$ and $U^{-1}$, and asks for $|A|$ and $A^{-1}$. All three past finals ask for the $LDU$ decomposition of a $3\times3$, and two of them for the inverse from it; the Christmas exams AY2024 and AY2025 don't. AY2024 Quiz 12, from the January classes, asks an $LU$ and an $LDU$ decomposition and the inverse from them. **Master:** elimination without swaps, with each multiplier written down; $|A|$ as the product of the pivots, and $A^{-1}=U^{-1}L^{-1}$, in the reverse order. Written before its class from the past papers and the textbook. Quiz 17, from Classes 48 and 49, shows that $A=LU$ was taught before the Christmas exam, so it can be on it.`,
    ideas: R`
- **Diagonal and triangular matrices:** a diagonal $D=\operatorname{diag}(d_1,\dots,d_n)$ is invertible exactly when no $d_i$ is $0$, and then $D^{-1}=\operatorname{diag}(\frac{1}{d_1},\dots,\frac{1}{d_n})$. A product of lower (upper) triangular matrices is lower (upper) triangular, and so is the inverse of one with no $0$ on its diagonal.
- **The decomposition:** $A=LDU$, with $L$ lower triangular with $1$s on its diagonal, $D$ diagonal, and $U$ upper triangular with $1$s on its diagonal. It exists when Gaussian elimination needs no row swaps, every pivot not $0$, and then it is unique.
- **How:** eliminate with row $i$ $-\,l_{ij}\times$ row $j$ only. Each multiplier $l_{ij}$ goes into $L$ at row $i$, column $j$; the pivots go into $D$; and $U$ is the row echelon form with each row divided by its pivot. For example,
$$A=\begin{pmatrix}1&2&-1\\2&7&1\\-1&4&9\end{pmatrix}$$
takes row 2 $-\,2\times$ row 1, row 3 $+$ row 1 (so $l_{31}=-1$), then row 3 $-\,2\times$ row 2:
$$\begin{pmatrix}1&2&-1\\0&3&3\\0&0&2\end{pmatrix}$$
So
$$\begin{gathered}L=\begin{pmatrix}1&0&0\\2&1&0\\-1&2&1\end{pmatrix},\quad D=\begin{pmatrix}1&0&0\\0&3&0\\0&0&2\end{pmatrix}\\U=\begin{pmatrix}1&2&-1\\0&1&1\\0&0&1\end{pmatrix}\end{gathered}$$
- **Determinant:** $|A|=|L||D||U|$ is the product of the pivots: $1\cdot3\cdot2=6$ in the example.
- **A symmetric matrix:** $U=L^T$, so $A=LDL^T$.
- **$LU$ with the pivots in $U$:** Quiz 17 writes $A=LU$ with $U$ the row echelon form itself, its diagonal the pivots ($U$ here is $D$ times the $U$ of $LDU$). Then $|A|=|L||U|$ is the product of $U$'s diagonal, as $|L|=1$, and $A^{-1}=U^{-1}L^{-1}$. When every pivot is $1$, $U$ has $1$s on its diagonal and $|A|=1$.
- **The inverse:** $A^{-1}=U^{-1}D^{-1}L^{-1}$, in reverse order. $D^{-1}$ has the reciprocals, and the inverses of the triangles follow from their entries:
$$\begin{aligned}&\begin{pmatrix}1&0&0\\l_{21}&1&0\\l_{31}&l_{32}&1\end{pmatrix}^{-1}\\&=\begin{pmatrix}1&0&0\\-l_{21}&1&0\\l_{21}l_{32}-l_{31}&-l_{32}&1\end{pmatrix}\end{aligned}$$
and $U^{-1}$ follows the same pattern, as $U^{-1}=\big((U^T)^{-1}\big)^T$.`,
    watch: R`
- The multiplier goes into $L$ with the sign it has in row $i$ $-\,l_{ij}\times$ row $j$: row 3 $+$ row 1 puts $-1$ in $L$.
- $U$ has $1$s on its diagonal: divide each row of the row echelon form by its pivot, and put the pivots in $D$.
- Use no row swaps and don't scale rows while eliminating: a $0$ pivot means there is no $LDU$ decomposition of this form.
- $A^{-1}=U^{-1}D^{-1}L^{-1}$: the order reverses.
- In $L^{-1}$ the entries below the diagonal change sign, and the corner is $l_{21}l_{32}-l_{31}$, not just $-l_{31}$.`,
  },
];

export const habits = R`
- Write each matrix's size ($m\times n$) next to it before anything else: it decides which sums, products, determinants and inverses exist.
- For every product, determinant or inverse of a set of matrices, list what is defined first, then calculate.
- Work one position at a time, and write every sign: $2a_{ij}-3b_{ij}$ with $b_{ij}<0$ becomes a sum.
- Keep entries exact: fractions such as $\frac{3}{2}$ and roots such as $\sqrt3$, not decimals.
- For $A^*$, conjugate and transpose, and check that the size turned round.
- Before expanding a determinant, look for a triangle, blocks, a row or column with one entry that isn't $0$, and rows or columns that are multiples of each other.
- Write the sign of each cofactor before its minor, and the operations you use next to the rows (row 2 $+\,2\times$ row 1).
- With a constant such as $a$ in a matrix, split into cases instead of dividing by something that can be $0$.
- After an inverse, multiply it back, and put roots back into the equations.`;

// ---------------- Practice ----------------
// Every problem has its `id`, the key for its saved mark in this page's own store: append new problems and never renumber.
export const practice = {
  // Part 1: matrices and products
  u1: [
    { id: '1.1', src: 'Size and entries', added: NOV24,
      stem: R`Let
$$A=\begin{pmatrix}4&-1&0&7\\2&5&-3&1\\-6&8&9&-2\end{pmatrix}$$`,
      parts: [R`What is the size of $A$?`, R`Find $a_{23}$ and $a_{32}$.`, R`Find $a_{14}+a_{41}$, or say why it doesn't exist.`],
      hint: R`Rows come first: $a_{ij}$ is in row $i$ and column $j$.`,
      answer: [R`(1) $3\times4$`, R`(2) $a_{23}=-3$, $a_{32}=8$`, R`(3) It doesn't exist: $A$ has no row $4$.`],
      sol: R`
**(1)** $A$ has $3$ rows and $4$ columns, so it is a $3\times4$ matrix.

**(2)** $a_{23}$ is in row $2$, column $3$: $a_{23}=-3$. $a_{32}$ is in row $3$, column $2$: $a_{32}=8$. Swapping the two indices gives a different entry.

**(3)** $a_{14}=7$ is in row $1$, column $4$, but $a_{41}$ would be in row $4$, and $A$ has only $3$ rows. So $a_{14}+a_{41}$ doesn't exist.` },
    { id: '1.2', src: 'Sum and difference', added: NOV24,
      stem: R`Work out each matrix, where
$$\begin{gathered}A=\begin{pmatrix}2&-1&4\\0&3&-5\end{pmatrix}\\B=\begin{pmatrix}-3&2&1\\6&-4&2\end{pmatrix}\end{gathered}$$`,
      parts: [R`$A+B$`, R`$A-B$`],
      hint: R`Both are $2\times3$, so both are defined. Work position by position, and watch the signs in $A-B$.`,
      answer: [R`(1) $\begin{pmatrix}-1&1&5\\6&-1&-3\end{pmatrix}$`, R`(2) $\begin{pmatrix}5&-3&3\\-6&7&-7\end{pmatrix}$`],
      sol: R`
$A$ and $B$ are both $2\times3$, so both are defined, and each result is $2\times3$ too.

**(1)** Add matching entries:
$$\begin{aligned}A+B&=\begin{pmatrix}2-3&-1+2&4+1\\0+6&3-4&-5+2\end{pmatrix}\\[4pt]&=\begin{pmatrix}-1&1&5\\6&-1&-3\end{pmatrix}\end{aligned}$$

**(2)** Subtract matching entries. A negative entry of $B$ turns into a plus:
$$\begin{aligned}A-B&=\begin{pmatrix}2+3&-1-2&4-1\\0-6&3+4&-5-2\end{pmatrix}\\[4pt]&=\begin{pmatrix}5&-3&3\\-6&7&-7\end{pmatrix}\end{aligned}$$` },
    { id: '1.3', src: 'Like the class example', added: NOV24,
      stem: R`Work out each matrix, where
$$\begin{gathered}A=\begin{pmatrix}1&0&-2\\3&-1&4\end{pmatrix}\\B=\begin{pmatrix}2&-3&1\\-1&0&5\end{pmatrix}\end{gathered}$$`,
      parts: [R`$3A-2B$`, R`$2(A-B)+B$. Simplify it with the laws first.`],
      hint: R`(1) Work out $3A$ and $2B$ first. (2) The distributive law turns $2(A-B)+B$ into $2A-B$.`,
      answer: [R`(1) $\begin{pmatrix}-1&6&-8\\11&-3&2\end{pmatrix}$`, R`(2) $\begin{pmatrix}0&3&-5\\7&-2&3\end{pmatrix}$`],
      sol: R`
**(1)** Multiply first:
$$\begin{gathered}3A=\begin{pmatrix}3&0&-6\\9&-3&12\end{pmatrix}\\2B=\begin{pmatrix}4&-6&2\\-2&0&10\end{pmatrix}\end{gathered}$$
Then subtract position by position:
$$\begin{aligned}3A-2B&=\begin{pmatrix}3-4&0+6&-6-2\\9+2&-3-0&12-10\end{pmatrix}\\[4pt]&=\begin{pmatrix}-1&6&-8\\11&-3&2\end{pmatrix}\end{aligned}$$

**(2)** By the distributive law, $2(A-B)+B=2A-2B+B=2A-B$. So
$$\begin{aligned}2A-B&=\begin{pmatrix}2-2&0+3&-4-1\\6+1&-2-0&8-5\end{pmatrix}\\[4pt]&=\begin{pmatrix}0&3&-5\\7&-2&3\end{pmatrix}\end{aligned}$$
Working out $2(A-B)$ first and then adding $B$ gives the same matrix, in more steps.` },
    { id: '1.4', src: 'Which ones are defined?', added: NOV24,
      stem: R`$A$ and $C$ are $2\times3$ matrices, $B$ is $3\times2$ and $D$ is $2\times2$. Which of these are defined? Give the size of each one that is.`,
      parts: [R`$A+C$`, R`$A+B$`, R`$3A-2C$`, R`$B-D$`],
      hint: R`A sum or a difference needs two matrices of the same size. A scalar multiple keeps the size.`,
      answer: [R`(1) Defined, $2\times3$`, R`(2) Not defined`, R`(3) Defined, $2\times3$`, R`(4) Not defined`],
      sol: R`
A sum or a difference is defined only for two matrices of the same size, and the result has that size. A scalar multiple keeps the size: $3A$ and $2C$ are still $2\times3$.

**(1)** $A$ and $C$ are both $2\times3$, so $A+C$ is defined and is $2\times3$.

**(2)** $2\times3$ and $3\times2$ are different sizes, even though both use the numbers $2$ and $3$: $A+B$ is not defined.

**(3)** $3A$ and $2C$ are both $2\times3$, so $3A-2C$ is defined and is $2\times3$.

**(4)** $3\times2$ and $2\times2$ are different sizes: $B-D$ is not defined.` },
    { id: '1.5', src: 'Equal matrices', added: NOV24,
      stem: R`Find the unknowns, or show that there are none.`,
      parts: [R`$\mathord{\begin{pmatrix}x+y&3\\2z&x-y\end{pmatrix}=\begin{pmatrix}7&3\\-4&1\end{pmatrix}}$`, R`$\mathord{\begin{pmatrix}a+1&2\\0&a\end{pmatrix}=\begin{pmatrix}3&2\\0&1\end{pmatrix}}$`],
      hint: R`Equal matrices have equal entries: write one equation for each position.`,
      answer: [R`(1) $x=4$, $y=3$, $z=-2$`, R`(2) No solution`],
      sol: R`
Both sides are $2\times2$ each time, so each matrix equation means four equations, one per entry.

**(1)** The entries give $x+y=7$, $3=3$, $2z=-4$ and $x-y=1$. Adding the first and the last: $2x=8$, so $x=4$ and $y=3$. From $2z=-4$, $z=-2$.

**(2)** The top-left entries give $a+1=3$, so $a=2$. The bottom-right entries give $a=1$. Both can't hold, so there is no solution: the two matrices are never equal.` },
    { id: '1.8', src: 'Transpose, then combine', added: NOV29,
      stem: R`Let
$$A=\begin{pmatrix}3&0&-2\\1&4&5\end{pmatrix},\quad B=\begin{pmatrix}1&-1\\2&0\\0&3\end{pmatrix}$$`,
      parts: [R`Write $A^T$ and give its size.`, R`Calculate $A^T-2B$.`, R`Is $A-2B$ defined?`],
      hint: R`The rows of $A$ become the columns of $A^T$. A difference needs two matrices of the same size.`,
      answer: [R`(1) $\mathord{A^T=\begin{pmatrix}3&1\\0&4\\-2&5\end{pmatrix}}$, a $3\times2$ matrix`, R`(2) $\begin{pmatrix}1&3\\-4&4\\-2&-1\end{pmatrix}$`, R`(3) No: $A$ is $2\times3$ and $2B$ is $3\times2$.`],
      sol: R`
**(1)** The rows of $A$ become the columns of $A^T$. $A$ is $2\times3$, so $A^T$ is $3\times2$:
$$A^T=\begin{pmatrix}3&1\\0&4\\-2&5\end{pmatrix}$$

**(2)** $A^T$ and $B$ are both $3\times2$, so the combination is defined. With $\mathord{2B=\begin{pmatrix}2&-2\\4&0\\0&6\end{pmatrix}}$:
$$\begin{aligned}A^T-2B&=\begin{pmatrix}3-2&1+2\\0-4&4-0\\-2-0&5-6\end{pmatrix}\\[4pt]&=\begin{pmatrix}1&3\\-4&4\\-2&-1\end{pmatrix}\end{aligned}$$

**(3)** $A$ is $2\times3$ and $2B$ is $3\times2$: different sizes, so $A-2B$ is not defined. Transposing $A$ first is what made (2) work.` },
    { id: '1.9', src: 'Simplify, then calculate', added: NOV29,
      stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}1&0&2\\-1&3&1\end{pmatrix}\\B=\begin{pmatrix}2&1&-1\\0&-2&1\end{pmatrix}\end{gathered}$$
Calculate $3(A-2B)-2(A-B)$.`,
      parts: [],
      hint: R`Expand and collect first, as with numbers: the answer is one short combination of $A$ and $B$.`,
      answer: [R`$\mathord{A-4B=\begin{pmatrix}-7&-4&6\\-1&11&-3\end{pmatrix}}$`],
      sol: R`
**(1)** Expand and collect:
$$\begin{aligned}&3(A-2B)-2(A-B)\\&=3A-6B-2A+2B\\&=A-4B\end{aligned}$$

**(2)** With $\mathord{4B=\begin{pmatrix}8&4&-4\\0&-8&4\end{pmatrix}}$:
$$\begin{aligned}A-4B&=\begin{pmatrix}1-8&0-4&2+4\\-1-0&3+8&1-4\end{pmatrix}\\[4pt]&=\begin{pmatrix}-7&-4&6\\-1&11&-3\end{pmatrix}\end{aligned}$$` },
    { id: '1.10', src: 'Which products are defined?', added: NOV29,
      stem: R`$A$ is a $2\times3$ matrix, $B$ is $3\times3$ and $C$ is $3\times1$. Which products of two of them (squares included) are defined, and what size is each one?`,
      parts: [],
      hint: R`There are nine products: $A^2$, $AB$, $AC$, $BA$, $B^2$, $BC$, $CA$, $CB$ and $C^2$. Write the two sizes side by side and compare the inner numbers.`,
      answer: [R`$AB$ ($2\times3$), $AC$ ($2\times1$), $B^2$ ($3\times3$) and $BC$ ($3\times1$); the other five are not defined.`],
      sol: R`
$XY$ is defined when the number of columns of $X$ equals the number of rows of $Y$, and then it has the rows of $X$ and the columns of $Y$.

- $AB$: $(2\times3)(3\times3)$, defined, $2\times3$
- $AC$: $(2\times3)(3\times1)$, defined, $2\times1$
- $B^2$: $(3\times3)(3\times3)$, defined, $3\times3$
- $BC$: $(3\times3)(3\times1)$, defined, $3\times1$
- $A^2$, $BA$, $CA$, $CB$ and $C^2$: the inner numbers differ, so not defined` },
    { id: '1.11', src: 'All the products', added: NOV29,
      stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}1&-1\\2&0\end{pmatrix},\quad B=\begin{pmatrix}0&1&2\\3&-1&1\end{pmatrix}\\[6pt]C=\begin{pmatrix}1\\0\\-2\end{pmatrix}\end{gathered}$$
Calculate every product of two of them (squares included) that can be defined.`,
      parts: [],
      hint: R`First find from the sizes which of the nine products are defined, then calculate only those.`,
      answer: [R`$\mathord{A^2=\begin{pmatrix}-1&-1\\2&-2\end{pmatrix}}$, $\mathord{AB=\begin{pmatrix}-3&2&1\\0&2&4\end{pmatrix}}$ and $\mathord{BC=\begin{pmatrix}-4\\1\end{pmatrix}}$; the other six are not defined.`],
      sol: R`
**(1)** The sizes: $A$ is $2\times2$, $B$ is $2\times3$ and $C$ is $3\times1$. Defined: $A^2$ ($2\times2$), $AB$ ($2\times3$) and $BC$ ($2\times1$). Not defined: $AC$, $BA$, $B^2$, $CA$, $CB$ and $C^2$.

**(2)** The square of $A$. For example, its top-left entry is $1\cdot1+(-1)\cdot2=-1$:
$$\begin{aligned}A^2&=\begin{pmatrix}1&-1\\2&0\end{pmatrix}\begin{pmatrix}1&-1\\2&0\end{pmatrix}\\&=\begin{pmatrix}-1&-1\\2&-2\end{pmatrix}\end{aligned}$$

**(3)** Row by column, $AB$ is $2\times3$. For example, its top-left entry is $1\cdot0+(-1)\cdot3=-3$:
$$AB=\begin{pmatrix}-3&2&1\\0&2&4\end{pmatrix}$$

**(4)** $BC$ has one column: $0\cdot1+1\cdot0+2\cdot(-2)=-4$ and $3\cdot1+(-1)\cdot0+1\cdot(-2)=1$, so $\mathord{BC=\begin{pmatrix}-4\\1\end{pmatrix}}$.` },
    { id: '1.12', src: 'AB and BA', added: NOV29,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&-1\\0&3\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}1&4\\-2&1\end{pmatrix}}$.`,
      parts: [R`$AB$`, R`$BA$`, R`Do $A$ and $B$ commute?`],
      hint: R`Row of the left matrix times column of the right one. For $BA$ the rows come from $B$.`,
      answer: [R`(1) $\begin{pmatrix}4&7\\-6&3\end{pmatrix}$`, R`(2) $\begin{pmatrix}2&11\\-4&5\end{pmatrix}$`, R`(3) No: $AB\ne BA$.`],
      sol: R`
**(1)** The top row of $A$ is $(2,-1)$, so the top row of $AB$ is $2\cdot1+(-1)\cdot(-2)=4$ and $2\cdot4+(-1)\cdot1=7$. The bottom row $(0,3)$ gives $0\cdot1+3\cdot(-2)=-6$ and $0\cdot4+3\cdot1=3$:
$$AB=\begin{pmatrix}4&7\\-6&3\end{pmatrix}$$

**(2)** Now the rows of $B$ go with the columns of $A$:
$$BA=\begin{pmatrix}2&11\\-4&5\end{pmatrix}$$

**(3)** $AB\ne BA$, so $A$ and $B$ don't commute. Most pairs of matrices don't.` },
    { id: '1.33', src: 'The trace', added: DEC18,
      stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}3&1\\-2&4\end{pmatrix}\\B=\begin{pmatrix}1&-2\\5&0\end{pmatrix}\end{gathered}$$`,
      parts: [R`$\operatorname{tr}A$, $\operatorname{tr}B$ and $\operatorname{tr}(A+B)$`, R`$AB$, $BA$ and their traces`, R`Is $\operatorname{tr}(AB)=\operatorname{tr}A\cdot\operatorname{tr}B$?`],
      hint: R`The trace adds the diagonal entries. $\operatorname{tr}(AB)=\operatorname{tr}(BA)$ even when $AB\ne BA$.`,
      answer: [R`(1) $7$, $1$ and $8$`, R`(2) $\mathord{AB=\begin{pmatrix}8&-6\\18&4\end{pmatrix}}$ and $\mathord{BA=\begin{pmatrix}7&-7\\15&5\end{pmatrix}}$, both with the trace $12$`, R`(3) No: $7\cdot1=7\ne12$`],
      sol: R`
**(1)** $\operatorname{tr}A=3+4=7$ and $\operatorname{tr}B=1+0=1$. $A+B$ has the diagonal $4$ and $4$, so $\operatorname{tr}(A+B)=8=7+1$.

**(2)** Row times column:
$$\begin{gathered}AB=\begin{pmatrix}8&-6\\18&4\end{pmatrix}\\BA=\begin{pmatrix}7&-7\\15&5\end{pmatrix}\end{gathered}$$
$AB\ne BA$, but both traces are $8+4=7+5=12$.

**(3)** No: $\operatorname{tr}A\cdot\operatorname{tr}B=7\cdot1=7$, while $\operatorname{tr}(AB)=12$. The trace of a product is not the product of the traces.` },
    { id: '1.34', src: 'Inner and outer products', added: DEC18,
      stem: R`Let $\mathbf u=(2,-1,1)^T$ and $\mathbf v=(1,3,-2)^T$, as columns.`,
      parts: [R`$\mathbf u^T\mathbf v$`, R`$\mathbf u\mathbf v^T$`, R`$\mathbf v\mathbf u^T$ and $\operatorname{tr}(\mathbf u\mathbf v^T)$`],
      hint: R`$\mathbf u^T\mathbf v$ is $(1\times3)(3\times1)$, a number; $\mathbf u\mathbf v^T$ is $(3\times1)(1\times3)$, a $3\times3$ matrix with $u_iv_j$ in row $i$ and column $j$.`,
      answer: [R`(1) $-3$`, R`(2) $\begin{pmatrix}2&6&-4\\-1&-3&2\\1&3&-2\end{pmatrix}$`, R`(3) $\begin{pmatrix}2&-1&1\\6&-3&3\\-4&2&-2\end{pmatrix}$, the transpose of (2); the trace is $-3$`],
      sol: R`
**(1)** Row times column: $\mathbf u^T\mathbf v=2\cdot1+(-1)\cdot3+1\cdot(-2)=-3$, a number (a $1\times1$ matrix).

**(2)** Row $i$ of $\mathbf u\mathbf v^T$ is $u_i$ times $\mathbf v^T$:
$$\mathbf u\mathbf v^T=\begin{pmatrix}2&6&-4\\-1&-3&2\\1&3&-2\end{pmatrix}$$

**(3)** $\mathbf v\mathbf u^T=(\mathbf u\mathbf v^T)^T$, the transpose:
$$\mathbf v\mathbf u^T=\begin{pmatrix}2&-1&1\\6&-3&3\\-4&2&-2\end{pmatrix}$$
The trace of $\mathbf u\mathbf v^T$ is $2-3-2=-3$, the inner product of (1).` },
    { id: '1.35', src: 'A zero product, and (A + B)²', added: DEC18,
      stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}1&2\\2&4\end{pmatrix}\\B=\begin{pmatrix}2&-6\\-1&3\end{pmatrix}\end{gathered}$$`,
      parts: [R`$AB$ and $BA$`, R`$(A+B)^2$, and $A^2+2AB+B^2$`],
      hint: R`Multiply in both orders. $(A+B)^2=A^2+AB+BA+B^2$.`,
      answer: [R`(1) $AB=O$, but $\mathord{BA=\begin{pmatrix}-10&-20\\5&10\end{pmatrix}}$`, R`(2) $\mathord{(A+B)^2=\begin{pmatrix}5&-40\\10&45\end{pmatrix}}$, while $\mathord{A^2+2AB+B^2=\begin{pmatrix}15&-20\\5&35\end{pmatrix}}$`],
      sol: R`
**(1)** Row times column:
$$\begin{aligned}AB&=\begin{pmatrix}2-2&-6+6\\4-4&-12+12\end{pmatrix}=O\\BA&=\begin{pmatrix}2-12&4-24\\-1+6&-2+12\end{pmatrix}\\&=\begin{pmatrix}-10&-20\\5&10\end{pmatrix}\end{aligned}$$
Neither $A$ nor $B$ is $O$, yet $AB=O$, and $BA\ne O$.

**(2)** $\mathord{A+B=\begin{pmatrix}3&-4\\1&7\end{pmatrix}}$, so
$$\begin{aligned}(A+B)^2&=\begin{pmatrix}9-4&-12-28\\3+7&-4+49\end{pmatrix}\\&=\begin{pmatrix}5&-40\\10&45\end{pmatrix}\end{aligned}$$
With $\mathord{A^2=\begin{pmatrix}5&10\\10&20\end{pmatrix}}$ and $\mathord{B^2=\begin{pmatrix}10&-30\\-5&15\end{pmatrix}}$, and $AB=O$:
$$A^2+2AB+B^2=\begin{pmatrix}15&-20\\5&35\end{pmatrix}$$
That isn't $(A+B)^2$: the right expansion is $A^2+AB+BA+B^2$, and here $BA\ne AB$.` },
  ],
  // Part 2: complex matrices (new, 14 Dec)
  u5: [
    { id: '5.1', src: 'Conjugates and sizes', added: DEC14,
      stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}1-i&2&3i\\-4&2+5i&-1\end{pmatrix}\\[4pt]B=\begin{pmatrix}2i\\1+i\\-3\end{pmatrix},\quad C=\begin{pmatrix}3&-1\\0&2\end{pmatrix}\end{gathered}$$`,
      parts: [R`Find $\bar A$, the conjugate of $A$.`, R`Find the Hermitian conjugate $A^*$. What is its size?`, R`Find $B^*$ and $C^*$.`],
      hint: R`$A^*=\bar A^{\,T}$: conjugate every entry (only the imaginary parts change sign), then turn the rows into columns.`,
      answer: [R`(1) $\begin{pmatrix}1+i&2&-3i\\-4&2-5i&-1\end{pmatrix}$`, R`(2) $\begin{pmatrix}1+i&-4\\2&2-5i\\-3i&-1\end{pmatrix}$, a $3\times2$ matrix`, R`(3) $\mathord{B^*=\begin{pmatrix}-2i&1-i&-3\end{pmatrix}}$ and $\mathord{C^*=C^T=\begin{pmatrix}3&0\\-1&2\end{pmatrix}}$`],
      sol: R`
**(1)** Change the sign of every imaginary part; the real entries $2$, $-4$ and $-1$ stay:
$$\bar A=\begin{pmatrix}1+i&2&-3i\\-4&2-5i&-1\end{pmatrix}$$

**(2)** Transpose $\bar A$: its first row becomes the first column, and its second row the second column. $A$ is $2\times3$, so $A^*$ is $3\times2$:
$$A^*=\begin{pmatrix}1+i&-4\\2&2-5i\\-3i&-1\end{pmatrix}$$
Check one entry: $(A^*)_{32}=\overline{a_{23}}=\overline{-1}=-1$.

**(3)** $B$ is a column, so $B^*$ is the row of its conjugates: $\mathord{B^*=\begin{pmatrix}-2i&1-i&-3\end{pmatrix}}$. $C$ is real, so conjugating changes nothing and $\mathord{C^*=C^T=\begin{pmatrix}3&0\\-1&2\end{pmatrix}}$.` },
    { id: '5.2', src: 'KᵀK and K*K', added: DEC14,
      stem: R`Let
$$K=\begin{pmatrix}1&i\\i&2\\1-i&0\end{pmatrix}$$`,
      parts: [R`Calculate $K^TK$.`, R`Calculate $K^*K$.`, R`Which of the two is Hermitian? Look at their diagonals.`],
      hint: R`Both are $2\times2$. In $K^*K$ the first factor is conjugated: its $(i,j)$ entry is the conjugate of column $i$ of $K$ times column $j$.`,
      answer: [R`(1) $\begin{pmatrix}-2i&3i\\3i&3\end{pmatrix}$`, R`(2) $\begin{pmatrix}4&-i\\i&5\end{pmatrix}$`, R`(3) $K^*K$: its diagonal is real and its other two entries are conjugates. $K^TK$ is symmetric but not Hermitian.`],
      sol: R`
**(1)** $\mathord{K^T=\begin{pmatrix}1&i&1-i\\i&2&0\end{pmatrix}}$, and each entry of $K^TK$ is a column of $K$ times a column, with no conjugate:
$$\begin{aligned}(K^TK)_{11}&=1+i^2+(1-i)^2=-2i\\(K^TK)_{12}&=i+2i+0=3i\\(K^TK)_{22}&=i^2+4+0=3\end{aligned}$$
so $\mathord{K^TK=\begin{pmatrix}-2i&3i\\3i&3\end{pmatrix}}$.

**(2)** $\mathord{K^*=\begin{pmatrix}1&-i&1+i\\-i&2&0\end{pmatrix}}$. Now the first column of each pair is conjugated:
$$\begin{aligned}(K^*K)_{11}&=1+1+2=4\\(K^*K)_{12}&=i-2i+0=-i\\(K^*K)_{21}&=-i+2i+0=i\\(K^*K)_{22}&=1+4+0=5\end{aligned}$$
So $\mathord{K^*K=\begin{pmatrix}4&-i\\i&5\end{pmatrix}}$. The diagonal holds $|1|^2+|i|^2+|1-i|^2=4$ and $|i|^2+|2|^2=5$.

**(3)** $K^*K$ is Hermitian: its diagonal is real, and $-i$ and $i$ are conjugates. $K^TK$ is symmetric, but its corner $-2i$ isn't real, so it isn't Hermitian.` },
    { id: '5.3', src: 'A Hermitian matrix with unknowns', added: DEC14,
      stem: R`The matrix
$$H=\begin{pmatrix}p+2&p+2i&r+i\\pq-2i&2q&q+si\\2-s-i&r+1-pi&r-1\end{pmatrix}$$
is Hermitian, and $p$, $q$, $r$ and $s$ are real numbers.`,
      parts: [R`Write the conditions on $p$, $q$, $r$ and $s$.`, R`When $p=0$, find $q$, $r$ and $s$, and write out $H$.`, R`When $p\ne0$, find $p$, $q$, $r$ and $s$, and write out $H$.`],
      hint: R`The diagonal is already real. Each mirror pair needs $h_{ji}=\overline{h_{ij}}$: real parts equal and imaginary parts opposite.`,
      answer: [R`(1) $pq=p$, $r+s=2$, $q=r+1$ and $s=p$`, R`(2) $q=3$, $r=2$, $s=0$; $\mathord{H=\begin{pmatrix}2&2i&2+i\\-2i&6&3\\2-i&3&1\end{pmatrix}}$`, R`(3) $p=2$, $q=1$, $r=0$, $s=2$; $\mathord{H=\begin{pmatrix}4&2+2i&i\\2-2i&2&1+2i\\-i&1-2i&-1\end{pmatrix}}$`],
      sol: R`
**(1)** The diagonal entries $p+2$, $2q$ and $r-1$ are real for any real numbers. The three mirror pairs give
$$\begin{aligned}h_{21}=\overline{h_{12}}:&\ \ pq-2i=p-2i\\h_{31}=\overline{h_{13}}:&\ \ 2-s-i=r-i\\h_{32}=\overline{h_{23}}:&\ \ r+1-pi=q-si\end{aligned}$$
Real and imaginary parts: $pq=p$ from the first; $2-s=r$, that is $r+s=2$, from the second; $r+1=q$ and $s=p$ from the third.

**(2)** $pq=p$ is $p(q-1)=0$. With $p=0$ it holds, and $s=p=0$, then $r=2-s=2$ and $q=r+1=3$. So
$$H=\begin{pmatrix}2&2i&2+i\\-2i&6&3\\2-i&3&1\end{pmatrix}$$

**(3)** With $p\ne0$, $p(q-1)=0$ gives $q=1$. Then $r=q-1=0$, $s=2-r=2$ and $p=s=2$. So
$$H=\begin{pmatrix}4&2+2i&i\\2-2i&2&1+2i\\-i&1-2i&-1\end{pmatrix}$$
Check: each entry below the diagonal is the conjugate of its mirror entry, and the diagonal $4,2,-1$ is real.` },
    { id: '5.4', src: 'An orthogonal matrix with unknowns', added: DEC14,
      stem: R`Let
$$Q=\frac{1}{3}\begin{pmatrix}1&2&a\\2&1&b\\2&-2&1\end{pmatrix}$$
with real numbers $a$ and $b$.`,
      parts: [R`Find $a$ and $b$ for which $Q$ is orthogonal.`, R`For those values, find $Q^{-1}$.`, R`Find $|Q|$.`],
      hint: R`$Q^TQ=I$: the columns of $Q$ have length $1$ and are at right angles to each other. Only the entries of $Q^TQ$ in column 3 hold $a$ and $b$.`,
      answer: [R`(1) $a=2$, $b=-2$`, R`(2) $\mathord{Q^{-1}=Q^T=\frac{1}{3}\begin{pmatrix}1&2&2\\2&1&-2\\2&-2&1\end{pmatrix}}$, which is $Q$ itself`, R`(3) $-1$`],
      sol: R`
**(1)** $(Q^TQ)_{ij}$ is column $i$ of $Q$ times column $j$. Columns 1 and 2 have length $1$ and are at right angles: $\frac{1}{9}(1+4+4)=1$, $\frac{1}{9}(4+1+4)=1$ and $\frac{1}{9}(2+2-4)=0$. Column 3 must be at right angles to both:
$$\begin{aligned}(Q^TQ)_{13}&=\frac{1}{9}(a+2b+2)=0\\(Q^TQ)_{23}&=\frac{1}{9}(2a+b-2)=0\end{aligned}$$
From the first, $a=-2-2b$; then $2(-2-2b)+b-2=0$ gives $b=-2$ and $a=2$. Its length: $\frac{1}{9}(a^2+b^2+1)=\frac{1}{9}(4+4+1)=1$. So $Q^TQ=I$.

**(2)** An orthogonal matrix has $Q^{-1}=Q^T$. Here $Q$ is also symmetric, so
$$Q^{-1}=Q^T=Q=\frac{1}{3}\begin{pmatrix}1&2&2\\2&1&-2\\2&-2&1\end{pmatrix}$$

**(3)** Each of the three rows has the factor $\frac{1}{3}$:
$$\begin{aligned}|Q|&=\frac{1}{27}\begin{vmatrix}1&2&2\\2&1&-2\\2&-2&1\end{vmatrix}\\&=\frac{-3-12-12}{27}=-1\end{aligned}$$
one of the two values $\pm1$ an orthogonal matrix can have.` },
    { id: '5.5', src: 'Unitary, Hermitian or neither', added: DEC14,
      stem: R`Let
$$U=\frac{1}{5}\begin{pmatrix}3&4i\\4i&3\end{pmatrix},\quad W=\begin{pmatrix}1&1\\0&1\end{pmatrix}$$`,
      parts: [R`Is $U$ unitary? Find $|U|$.`, R`$|W|=1$. Is $W$ unitary?`, R`$H$ is a $3\times3$ Hermitian matrix with $|H|=-2$. Find $|3H|$, $|H^*|$ and $|H^{-1}|$.`, R`For that $H$, which of $3H$, $iH$ and $H^2$ are Hermitian?`],
      hint: R`Unitary means $U^*U=I$. For an $n\times n$ matrix, $|kA|=k^n|A|$ and $|A^*|=\overline{|A|}$.`,
      answer: [R`(1) Yes: $U^*U=I$, and $|U|=1$`, R`(2) No: $\mathord{W^*W=\begin{pmatrix}1&1\\1&2\end{pmatrix}}\ne I$`, R`(3) $|3H|=-54$, $|H^*|=-2$, $|H^{-1}|=-\frac{1}{2}$`, R`(4) $3H$ and $H^2$; not $iH$`],
      sol: R`
**(1)** $U$ is symmetric, so $\mathord{U^*=\bar U=\frac{1}{5}\begin{pmatrix}3&-4i\\-4i&3\end{pmatrix}}$, and
$$\begin{aligned}U^*U&=\frac{1}{25}\begin{pmatrix}9+16&12i-12i\\-12i+12i&16+9\end{pmatrix}\\&=I\end{aligned}$$
So $U$ is unitary, and $|U|=\frac{1}{25}(9-16i^2)=\frac{25}{25}=1$.

**(2)** $W$ is real, so $W^*=W^T$, and
$$\begin{aligned}W^*W&=\begin{pmatrix}1&0\\1&1\end{pmatrix}\begin{pmatrix}1&1\\0&1\end{pmatrix}\\&=\begin{pmatrix}1&1\\1&2\end{pmatrix}\ne I\end{aligned}$$
$W$ is not unitary (nor orthogonal), although $|W|=1$: a determinant of $\pm1$ is not enough.

**(3)** $3H$ multiplies each of the three rows by $3$: $|3H|=3^3(-2)=-54$. $|H^*|=\overline{|H|}=-2$, a real number as for every Hermitian matrix. $|H^{-1}|=\frac{1}{|H|}=-\frac{1}{2}$.

**(4)** $(3H)^*=3H^*=3H$ and $(H^2)^*=H^*H^*=H^2$: both are Hermitian. But $(iH)^*=\bar iH^*=-iH$, so $iH$ is not Hermitian ($H\ne O$, since $|H|\ne0$).` },
    { id: '1.25', src: 'Symmetric matrices', added: NOV30,
      stem: R`Three questions on symmetric matrices, the square matrices with $A^T=A$.`,
      parts: [R`Find $x$ and $y$ that make $\mathord{\begin{pmatrix}1&x&3\\2&4&y\\3&-1&5\end{pmatrix}}$ symmetric.`,
              R`$\mathord{A=\begin{pmatrix}1&2\\2&3\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}0&1\\1&-1\end{pmatrix}}$ are symmetric. Is $AB$?`,
              R`For $\mathord{M=\begin{pmatrix}1&0&2\\-1&3&1\end{pmatrix}}$, calculate $MM^T$ and $M^TM$.`],
      hint: R`Symmetric means $a_{ij}=a_{ji}$: the entries mirror each other across the main diagonal.`,
      answer: [R`(1) $x=2$, $y=-1$`, R`(2) No: $\mathord{AB=\begin{pmatrix}2&-1\\3&-1\end{pmatrix}}$, because $AB\ne BA$.`,
               R`(3) $\mathord{MM^T=\begin{pmatrix}5&1\\1&11\end{pmatrix}}$ and $\mathord{M^TM=\begin{pmatrix}2&-3&1\\-3&9&3\\1&3&5\end{pmatrix}}$, both symmetric`],
      sol: R`
**(1)** Symmetric means $a_{ij}=a_{ji}$. So $x=a_{12}$ must equal $a_{21}=2$, and $y=a_{23}$ must equal $a_{32}=-1$. The pair $a_{13}=a_{31}=3$ already matches. So $x=2$ and $y=-1$.

**(2)** Row by column:
$$AB=\begin{pmatrix}2&-1\\3&-1\end{pmatrix}$$
It isn't symmetric ($-1\ne3$). Two symmetric matrices have a symmetric product only when they commute, and here $\mathord{BA=\begin{pmatrix}2&3\\-1&-1\end{pmatrix}}$, which is $(AB)^T$, not $AB$.

**(3)** $M$ is $2\times3$, so $MM^T$ is $2\times2$ and $M^TM$ is $3\times3$:
$$\begin{gathered}MM^T=\begin{pmatrix}5&1\\1&11\end{pmatrix}\\[6pt]M^TM=\begin{pmatrix}2&-3&1\\-3&9&3\\1&3&5\end{pmatrix}\end{gathered}$$
Both are symmetric, as $AA^T$ and $A^TA$ always are.` },
    { id: '5.6', src: 'Symmetric plus alternating', added: DEC18,
      stem: R`An alternating (skew-symmetric) matrix $K$ has $K^T=-K$. Let
$$A=\begin{pmatrix}2&5&-1\\1&0&3\\3&-1&4\end{pmatrix}$$`,
      parts: [R`Write $A=S+K$ with $S$ symmetric and $K$ alternating.`, R`Find the real numbers $p$, $q$, $r$, $s$ and $t$ that make $\mathord{N=\begin{pmatrix}p&2&q\\r&0&4\\1&s&t\end{pmatrix}}$ alternating.`],
      hint: R`$S=\frac{1}{2}(A+A^T)$ and $K=\frac{1}{2}(A-A^T)$. An alternating matrix has $0$ on its diagonal and $n_{ji}=-n_{ij}$.`,
      answer: [R`(1) $\mathord{S=\begin{pmatrix}2&3&1\\3&0&1\\1&1&4\end{pmatrix}}$, $\mathord{K=\begin{pmatrix}0&2&-2\\-2&0&2\\2&-2&0\end{pmatrix}}$`, R`(2) $p=t=0$, $q=-1$, $r=-2$, $s=-4$`],
      sol: R`
**(1)** $\mathord{A^T=\begin{pmatrix}2&1&3\\5&0&-1\\-1&3&4\end{pmatrix}}$, so
$$\begin{gathered}S=\frac{1}{2}(A+A^T)=\begin{pmatrix}2&3&1\\3&0&1\\1&1&4\end{pmatrix}\\K=\frac{1}{2}(A-A^T)=\begin{pmatrix}0&2&-2\\-2&0&2\\2&-2&0\end{pmatrix}\end{gathered}$$
$S^T=S$, $K^T=-K$, and $S+K=A$.

**(2)** The diagonal must be $0$: $p=0$ and $t=0$. Each entry below it is minus its mirror image: $r=-2$, $q=-1$ (against the $1$ in row 3) and $s=-4$.` },
    { id: '5.7', src: 'A 3 × 3 orthogonal matrix', added: DEC18,
      stem: R`Let
$$Q=\frac{1}{3}\begin{pmatrix}2&-2&1\\1&2&2\\2&1&-2\end{pmatrix}$$`,
      parts: [R`Show that $Q$ is orthogonal.`, R`Find $Q^{-1}$.`, R`Solve $\mathord{Q\mathbf x=\begin{pmatrix}3\\0\\3\end{pmatrix}}$.`],
      hint: R`Check that each column has length $1$ and that any two columns have the dot product $0$. Then $Q^{-1}=Q^T$.`,
      answer: [R`(1) $Q^TQ=I$`, R`(2) $\mathord{Q^{-1}=Q^T=\frac{1}{3}\begin{pmatrix}2&1&2\\-2&2&1\\1&2&-2\end{pmatrix}}$`, R`(3) $\mathbf x=(4,-1,-1)^T$`],
      sol: R`
**(1)** The columns of $3Q$ are $(2,1,2)$, $(-2,2,1)$ and $(1,2,-2)$. Each has the squared length $9$ (for example $4+1+4$), and each pair has the dot product $0$ ($-4+2+2$, $2+2-4$, $-2+4-2$). Dividing by $3$ makes the lengths $1$, so $Q^TQ=I$.

**(2)** For an orthogonal matrix the inverse is the transpose:
$$Q^{-1}=Q^T=\frac{1}{3}\begin{pmatrix}2&1&2\\-2&2&1\\1&2&-2\end{pmatrix}$$

**(3)** $\mathbf x=Q^T\mathbf b=\frac{1}{3}(6+0+6,\ -6+0+3,\ 3+0-6)=(4,-1,-1)$. Check: $Q\mathbf x=\frac{1}{3}(8+2-1,\ 4-2-2,\ 8-1+2)=(3,0,3)$.` },
  ],
  // Part 3: determinants
  u2: [
    { id: '1.16', src: '2 × 2 determinants', added: NOV29,
      stem: R`Calculate the determinant, or solve for $x$.`,
      parts: [R`$\begin{vmatrix}3&-2\\5&4\end{vmatrix}$`, R`$\begin{vmatrix}x&2\\3&x\end{vmatrix}=10$`],
      hint: R`Main diagonal multiplied, minus the other diagonal multiplied: $ad-bc$.`,
      answer: [R`(1) $22$`, R`(2) $x=4$ or $x=-4$`],
      sol: R`
**(1)** $3\cdot4-(-2)\cdot5=12+10=22$.

**(2)** $x\cdot x-2\cdot3=10$, so $x^2=16$ and $x=\pm4$.` },
    { id: '2.2', src: 'Minors, cofactors and expansion', added: DEC10,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&0&3\\2&-1&4\\0&5&-2\end{pmatrix}}$.`,
      parts: [R`Find the minor $M_{23}$ and the cofactor $C_{23}$.`, R`Find $|A|$ by expanding along row 1.`, R`Find $|A|$ again by expanding along column 1.`],
      hint: R`$C_{ij}=(-1)^{i+j}M_{ij}$. Place $(2,3)$ has the sign $(-1)^5=-1$.`,
      answer: [R`(1) $M_{23}=5$, $C_{23}=-5$`, R`(2) $12$`, R`(3) $12$`],
      sol: R`
**(1)** Delete row 2 and column 3: $M_{23}=\begin{vmatrix}1&0\\0&5\end{vmatrix}=5$, and $C_{23}=(-1)^{2+3}\cdot5=-5$.

**(2)** Along row 1, signs $+,-,+$; the $0$ drops out:
$$\begin{aligned}|A|&=1\begin{vmatrix}-1&4\\5&-2\end{vmatrix}+3\begin{vmatrix}2&-1\\0&5\end{vmatrix}\\&=(2-20)+3\cdot10=12\end{aligned}$$

**(3)** Along column 1, signs $+,-,+$; the $0$ drops out:
$$\begin{aligned}|A|&=1\begin{vmatrix}-1&4\\5&-2\end{vmatrix}-2\begin{vmatrix}0&3\\5&-2\end{vmatrix}\\&=-18-2(0-15)=12\end{aligned}$$
Every row and column gives the same number.` },
    { id: '2.1', src: 'Triangular determinants', added: DEC10,
      stem: R`Find each determinant.`,
      parts: [R`$\begin{vmatrix}3&0&0\\-2&-1&0\\5&4&2\end{vmatrix}$`, R`$\begin{vmatrix}2&7&-1&4\\0&-3&5&1\\0&0&1&8\\0&0&0&-2\end{vmatrix}$`, R`$\begin{vmatrix}4&1&3\\0&0&2\\0&0&5\end{vmatrix}$`],
      hint: R`A triangular determinant is the product of its diagonal.`,
      answer: [R`(1) $-6$`, R`(2) $12$`, R`(3) $0$`],
      sol: R`
**(1)** Lower triangular: $3\cdot(-1)\cdot2=-6$.

**(2)** Upper triangular: $2\cdot(-3)\cdot1\cdot(-2)=12$.

**(3)** Upper triangular with a $0$ on the diagonal: $4\cdot0\cdot5=0$. (Rows 2 and 3 are also multiples of each other.)` },
    { id: '2.3', src: 'Pick the best column', added: DEC10,
      stem: R`Find $\begin{vmatrix}2&0&1&-1\\3&0&-2&4\\1&5&0&2\\-1&0&3&1\end{vmatrix}$.`,
      parts: [],
      hint: R`Column 2 has only one entry that isn't $0$.`,
      answer: [R`$210$`],
      sol: R`
**(1)** Column 2 has only the $5$, in place $(3,2)$, with the sign $(-1)^{3+2}=-1$. Crossing out row 3 and column 2:
$$|A|=-5\begin{vmatrix}2&1&-1\\3&-2&4\\-1&3&1\end{vmatrix}$$

**(2)** Along row 1:
$$\begin{aligned}&2(-2-12)-1(3+4)+(-1)(9-2)\\&=-28-7-7=-42\end{aligned}$$
So $|A|=-5\cdot(-42)=210$.` },
    { id: '2.4', src: 'Row reduce to a triangle', added: DEC10,
      stem: R`Find $\begin{vmatrix}1&2&1&3\\-2&-3&0&-1\\-2&-3&1&3\\2&2&-3&1\end{vmatrix}$ with row operations.`,
      parts: [],
      hint: R`Adding a multiple of one row to another doesn't change the determinant. Clear column 1 under the $1$, then column 2.`,
      answer: [R`$9$`],
      sol: R`
**(1)** Row 2 $+\,2\times$ row 1, row 3 $+\,2\times$ row 1, row 4 $-\,2\times$ row 1:
$$\begin{vmatrix}1&2&1&3\\0&1&2&5\\0&1&3&9\\0&-2&-5&-5\end{vmatrix}$$

**(2)** Row 3 $-$ row 2 and row 4 $+\,2\times$ row 2, then row 4 $+$ row 3:
$$\begin{vmatrix}1&2&1&3\\0&1&2&5\\0&0&1&4\\0&0&-1&5\end{vmatrix}=\begin{vmatrix}1&2&1&3\\0&1&2&5\\0&0&1&4\\0&0&0&9\end{vmatrix}$$

**(3)** None of these operations changes the determinant, and the last one is triangular: $1\cdot1\cdot1\cdot9=9$.` },
    { id: '2.5', src: 'Spot the zero', added: DEC10,
      stem: R`Find each determinant, without expanding where you can.`,
      parts: [R`$\begin{vmatrix}1&2&3\\4&5&6\\2&4&6\end{vmatrix}$`, R`$\begin{vmatrix}2&-1&4\\0&3&1\\0&6&2\end{vmatrix}$`, R`$\begin{vmatrix}1&3&-1\\2&1&-2\\4&0&-4\end{vmatrix}$`, R`$\begin{vmatrix}1&2&3\\2&4&7\\0&1&5\end{vmatrix}$`],
      hint: R`Look for a row or column that is a multiple of another. In (4), check every entry.`,
      answer: [R`(1) $0$`, R`(2) $0$`, R`(3) $0$`, R`(4) $-1$`],
      sol: R`
**(1)** Row 3 is $2\times$ row 1, so the determinant is $0$.

**(2)** Row 3 is $2\times$ row 2, so the determinant is $0$.

**(3)** Column 3 is $-1$ times column 1, so the determinant is $0$.

**(4)** Rows 1 and 2 look alike, but $2\cdot3=6\ne7$: they are not multiples of each other. Expand along row 1:
$$\begin{aligned}&1(20-7)-2(10-0)+3(2-0)\\&=13-20+6=-1\end{aligned}$$` },
    { id: '2.8', src: 'Every determinant that exists', added: DEC14,
      stem: R`Calculate every determinant that can be defined for the four matrices
$$\begin{gathered}A=\begin{pmatrix}1&-2&0\\3&1&4\end{pmatrix},\quad B=\begin{pmatrix}5&-3\\2&1\end{pmatrix}\\[4pt]C=\begin{pmatrix}2&-i&1+i\\3&4&-1\\2i&1&-1+i\end{pmatrix}\\[4pt]D=\begin{pmatrix}0&0&0&3\\0&0&2&1\\0&-1&4&5\\2&6&1&-2\end{pmatrix}\end{gathered}$$`,
      parts: [R`Which of the four have a determinant?`, R`$|B|$`, R`$|C|$`, R`$|D|$`],
      hint: R`Only square matrices have one. Compare row 3 of $C$ with row 1. $D$ is a triangle on the other diagonal.`,
      answer: [R`(1) $B$, $C$ and $D$; $A$ is $2\times3$, so it has none`, R`(2) $11$`, R`(3) $0$`, R`(4) $-12$`],
      sol: R`
**(1)** A determinant needs a square matrix: $B$ is $2\times2$, $C$ is $3\times3$ and $D$ is $4\times4$. $A$ is $2\times3$, so $|A|$ is not defined.

**(2)** $|B|=5\cdot1-(-3)\cdot2=5+6=11$.

**(3)** Row 3 is $i$ times row 1: $i(2,\,-i,\,1+i)=(2i,\,1,\,-1+i)$. So row 3 $-\,i\times$ row 1 is a row of zeros, and $|C|=0$.

**(4)** Reverse the order of the rows, with the swaps $1\leftrightarrow4$ and $2\leftrightarrow3$. Two swaps leave the sign as it was, and the result is upper triangular:
$$\begin{aligned}|D|&=\begin{vmatrix}2&6&1&-2\\0&-1&4&5\\0&0&2&1\\0&0&0&3\end{vmatrix}\\&=2\cdot(-1)\cdot2\cdot3=-12\end{aligned}$$
Or expand along column 1, whose only entry that isn't $0$ is the $2$ in place $(4,1)$, with the sign $(-1)^{4+1}=-1$, and again along column 1:
$$\begin{aligned}|D|&=-2\begin{vmatrix}0&0&3\\0&2&1\\-1&4&5\end{vmatrix}\\&=-2\cdot(-1)\begin{vmatrix}0&3\\2&1\end{vmatrix}=-2\cdot6=-12\end{aligned}$$` },
    { id: '2.9', src: 'Block triangles and the block trick', added: DEC14,
      stem: R`Find each determinant.`,
      parts: [R`$\begin{vmatrix}3&1&0&0&0\\2&1&0&0&0\\4&-1&1&2&0\\0&5&3&1&1\\7&2&0&1&2\end{vmatrix}$`, R`$\begin{vmatrix}1&2&0&2\\-1&3&-2&1\\1&-2&3&-1\\2&0&2&1\end{vmatrix}$`],
      hint: R`(1) The top right $2\times3$ block is all zeros. (2) Swap columns 3 and 4, then rows 3 and 4, and compare the four $2\times2$ blocks.`,
      answer: [R`(1) $-11$`, R`(2) $-3$`],
      sol: R`
**(1)** The top right $2\times3$ block is zero, so this is a block triangle with the square blocks $\begin{pmatrix}3&1\\2&1\end{pmatrix}$ and $\begin{pmatrix}1&2&0\\3&1&1\\0&1&2\end{pmatrix}$ on its diagonal; the lower left block doesn't matter:
$$\begin{aligned}&\begin{vmatrix}3&1\\2&1\end{vmatrix}\cdot\begin{vmatrix}1&2&0\\3&1&1\\0&1&2\end{vmatrix}\\&=1\cdot\big(1(2-1)-2(6-0)\big)=-11\end{aligned}$$

**(2)** Swap columns 3 and 4 (sign $-$), then rows 3 and 4 (sign $+$ again):
$$\begin{vmatrix}1&2&2&0\\-1&3&1&-2\\2&0&1&2\\1&-2&-1&3\end{vmatrix}$$
Now the blocks are $A=\begin{pmatrix}1&2\\-1&3\end{pmatrix}$ at the top left and bottom right and $B=\begin{pmatrix}2&0\\1&-2\end{pmatrix}$ at the top right and bottom left, so the block trick gives
$$\begin{aligned}|A+B|\,|A-B|&=\begin{vmatrix}3&2\\0&1\end{vmatrix}\begin{vmatrix}-1&2\\-2&5\end{vmatrix}\\&=3\cdot(-5+4)=-3\end{aligned}$$` },
    { id: '2.10', src: 'An n × n pattern', added: DEC14,
      stem: R`$A_n$ is the $n\times n$ matrix whose entry in row $i$ and column $j$ is $\min(i,j)^2$, the square of the smaller of $i$ and $j$. For example,
$$A_4=\begin{pmatrix}1&1&1&1\\1&4&4&4\\1&4&9&9\\1&4&9&16\end{pmatrix}$$`,
      parts: [R`Find $|A_4|$.`, R`Find $|A_n|$.`],
      hint: R`Subtract each row from the one below it, starting at the bottom: row 4 $-$ row 3, row 3 $-$ row 2, row 2 $-$ row 1.`,
      answer: [R`(1) $105$`, R`(2) $1\cdot3\cdot5\cdots(2n-1)$`],
      sol: R`
**(1)** Row 4 $-$ row 3, then row 3 $-$ row 2, then row 2 $-$ row 1 (from the bottom, so each row loses the original row above it). None of these changes the determinant:
$$|A_4|=\begin{vmatrix}1&1&1&1\\0&3&3&3\\0&0&5&5\\0&0&0&7\end{vmatrix}=1\cdot3\cdot5\cdot7=105$$

**(2)** Row $k$ minus row $k-1$ is $0$ in the first $k-1$ places and $k^2-(k-1)^2=2k-1$ from place $k$ on. So the same steps leave a triangle with $1,3,5,\dots,2n-1$ on its diagonal:
$$|A_n|=1\cdot3\cdot5\cdots(2n-1)$$` },
    { id: '2.11', src: 'A determinant with a constant', added: DEC14,
      stem: R`Let
$$M=\begin{pmatrix}1&2&-1&1\\2&a+3&-1&2\\1&a+1&a+1&3\\-1&-2&a+2&a-1\end{pmatrix}$$`,
      parts: [R`Find $|M|$ as a product of factors.`, R`For which $a$ is $|M|=0$?`],
      hint: R`Clear column 1 under the $1$, then column 2 under row 2. Only the third row operation is needed, so the determinant doesn't change.`,
      answer: [R`(1) $|M|=(a-1)(a+1)(a-2)$`, R`(2) $a=1$, $a=-1$ and $a=2$`],
      sol: R`
**(1)** Row 2 $-\,2\times$ row 1, row 3 $-$ row 1 and row 4 $+$ row 1:
$$\begin{vmatrix}1&2&-1&1\\0&a-1&1&0\\0&a-1&a+2&2\\0&0&a+1&a\end{vmatrix}$$
Row 3 $-$ row 2, then row 4 $-$ row 3:
$$\begin{vmatrix}1&2&-1&1\\0&a-1&1&0\\0&0&a+1&2\\0&0&0&a-2\end{vmatrix}$$
A triangle: $|M|=1\cdot(a-1)(a+1)(a-2)$.

**(2)** $|M|=0$ when one of the factors is $0$: $a=1$, $a=-1$ or $a=2$. For any other $a$, $M$ is invertible.` },
    { id: '2.12', src: 'Vandermonde determinants', added: DEC14,
      stem: R`Use the product of the differences.`,
      parts: [R`$\begin{vmatrix}1&-1&1\\1&2&4\\1&3&9\end{vmatrix}$`, R`Find every $t$ with $\begin{vmatrix}1&1&1\\1&t&t^2\\1&4&16\end{vmatrix}=0$.`],
      hint: R`The rows $(1,x,x^2)$ for the numbers $a$, $b$ and $c$ give $(b-a)(c-a)(c-b)$.`,
      answer: [R`(1) $12$`, R`(2) $t=1$ and $t=4$`],
      sol: R`
**(1)** The rows are $(1,x,x^2)$ for $x=-1$, $2$ and $3$:
$$(2+1)(3+1)(3-2)=3\cdot4\cdot1=12$$
Check along row 1: $(18-12)+(9-4)+(3-2)=6+5+1=12$.

**(2)** Here the numbers are $1$, $t$ and $4$:
$$(t-1)(4-1)(4-t)=3(t-1)(4-t)$$
It is $0$ for $t=1$ and $t=4$, when two rows are equal.` },
    { id: '2.6', src: 'Rules of determinants', added: DEC10,
      stem: R`$A$ and $B$ are $3\times3$ matrices with $|A|=2$ and $|B|=-3$. Find`,
      parts: [R`$|AB|$`, R`$|2A|$`, R`$|A^{-1}B|$`, R`$|B^TA^3|$`],
      hint: R`$|AB|=|A||B|$, $|kA|=k^3|A|$ for a $3\times3$, $|A^{-1}|=\frac{1}{|A|}$ and $|B^T|=|B|$.`,
      answer: [R`(1) $-6$`, R`(2) $16$`, R`(3) $-\frac{3}{2}$`, R`(4) $-24$`],
      sol: R`
**(1)** $|AB|=|A||B|=2\cdot(-3)=-6$.

**(2)** All three rows are doubled: $|2A|=2^3\cdot2=16$.

**(3)** $|A^{-1}B|=\frac{1}{|A|}\cdot|B|=\frac{-3}{2}=-\frac{3}{2}$.

**(4)** $|B^TA^3|=|B|\cdot|A|^3=-3\cdot8=-24$.` },
    { id: '2.7', src: 'When is it invertible?', added: DEC10,
      stem: R`Let $\mathord{A=\begin{pmatrix}k&2&1\\2&k&1\\1&1&1\end{pmatrix}}$.`,
      parts: [R`Find $|A|$ in terms of $k$.`, R`For which $k$ does $A$ have no inverse?`],
      hint: R`$A$ has an inverse exactly when $|A|\ne0$.`,
      answer: [R`(1) $|A|=k^2-2k=k(k-2)$`, R`(2) $k=0$ and $k=2$`],
      sol: R`
**(1)** Along row 1:
$$\begin{aligned}|A|&=k(k-1)-2(2-1)+1(2-k)\\&=k^2-k-2+2-k=k^2-2k\end{aligned}$$

**(2)** $A$ has no inverse when $|A|=k(k-2)=0$: $k=0$ or $k=2$. Check: with $k=2$, rows 1 and 2 are both $(2,2,1)$.` },
    { id: '1.15', src: 'Volume of a parallelepiped', added: NOV29,
      stem: R`Let $\mathord{\mathbf a=\begin{pmatrix}2\\0\\1\end{pmatrix}}$, $\mathord{\mathbf b=\begin{pmatrix}1\\3\\0\end{pmatrix}}$ and $\mathord{\mathbf c=\begin{pmatrix}0\\1\\4\end{pmatrix}}$.`,
      parts: [R`Calculate the scalar triple product $\mathbf a\cdot(\mathbf b\times\mathbf c)$.`, R`Find the volume of the parallelepiped with the edges $\mathbf a$, $\mathbf b$ and $\mathbf c$.`,
              R`Show that $\mathbf u=(1,2,3)$, $\mathbf v=(2,0,1)$ and $\mathbf w=(3,2,4)$ span no volume.`],
      hint: R`Find $\mathbf b\times\mathbf c$ first, then its dot product with $\mathbf a$. For (3), a determinant of $0$ means the vectors lie in one plane.`,
      answer: [R`(1) $25$`, R`(2) $25$`, R`(3) Their triple product is $0$ (in fact $\mathbf w=\mathbf u+\mathbf v$), so the three lie in one plane.`],
      sol: R`
**(1)** The cross product, then the dot product with $\mathbf a=(2,0,1)$:
$$\mathbf b\times\mathbf c=\begin{pmatrix}3\cdot4-0\cdot1\\0\cdot0-1\cdot4\\1\cdot1-3\cdot0\end{pmatrix}=\begin{pmatrix}12\\-4\\1\end{pmatrix}$$
$$\mathbf a\cdot(\mathbf b\times\mathbf c)=24+0+1=25$$

**(2)** The volume is $|25|=25$.

**(3)** The determinant with rows $\mathbf u$, $\mathbf v$ and $\mathbf w$, expanded along the first row:
$$\begin{aligned}&1\cdot(0\cdot4-1\cdot2)-2\cdot(2\cdot4-1\cdot3)\\&\quad+3\cdot(2\cdot2-0\cdot3)\\&=-2-10+12=0\end{aligned}$$
The volume is $0$: in fact $\mathbf w=\mathbf u+\mathbf v$, so the three vectors lie in one plane and the box is flat.` },
    { id: '2.13', src: 'The big formula', added: DEC18,
      stem: R`The definition of a determinant has one signed term for each permutation.`,
      parts: [R`How many terms does the definition give for a $5\times5$ determinant?`, R`What sign does the term $a_{13}a_{21}a_{32}$ of a $3\times3$ determinant carry?`, R`What sign does the term $a_{12}a_{23}a_{34}a_{41}$ of a $4\times4$ determinant carry?`, R`Is $a_{11}a_{22}a_{23}a_{44}$ a term of a $4\times4$ determinant?`],
      hint: R`With the rows in order, read the column numbers and count the pairs out of order: an even count gives $+$, an odd one $-$.`,
      answer: [R`(1) $5!=120$`, R`(2) $+$: the permutation $(3,1,2)$ is even`, R`(3) $-$: the permutation $(2,3,4,1)$ is odd`, R`(4) No: it takes two entries from row 2 and none from row 3`],
      sol: R`
**(1)** One term for each ordering of the $5$ column numbers: $5!=5\cdot4\cdot3\cdot2\cdot1=120$.

**(2)** With the rows in order, the column numbers are $(3,1,2)$. The pairs out of order are $3>1$ and $3>2$: $2$ inversions, even, so the sign is $+$.

**(3)** The column numbers are $(2,3,4,1)$, with the inversions $2>1$, $3>1$ and $4>1$: $3$, odd, so the sign is $-$.

**(4)** No. A term takes exactly one entry from every row and every column, and this product takes two from row 2 and none from row 3.` },
    { id: '2.14', src: "Sarrus' rule", added: DEC18,
      stem: R`Use Sarrus' rule, then check by expanding along a row or a column.`,
      parts: [R`$\begin{vmatrix}2&1&3\\0&-1&4\\5&2&1\end{vmatrix}$`, R`$\begin{vmatrix}1&-2&0\\3&1&2\\-1&4&5\end{vmatrix}$`],
      hint: R`The three diagonals down to the right with $+$, the three down to the left with $-$.`,
      answer: [R`(1) $17$`, R`(2) $31$`],
      sol: R`
**(1)** The three diagonals down to the right, then minus the three down to the left:
$$\begin{aligned}&2\cdot(-1)\cdot1+1\cdot4\cdot5+3\cdot0\cdot2\\&\quad-3\cdot(-1)\cdot5-2\cdot4\cdot2-1\cdot0\cdot1\\&=-2+20+0+15-16-0=17\end{aligned}$$
Check along column 1: $2(-1-8)-0+5(4+3)=-18+35=17$.

**(2)** In the same way:
$$\begin{aligned}&1\cdot1\cdot5+(-2)\cdot2\cdot(-1)+0\cdot3\cdot4\\&\quad-0\cdot1\cdot(-1)-1\cdot2\cdot4-(-2)\cdot3\cdot5\\&=5+4+0-0-8+30=31\end{aligned}$$
Check along row 1: $1(5-8)+2(15+2)=-3+34=31$.` },
    { id: '2.15', src: 'Values of λ', added: DEC18,
      stem: R`Find every value of $\lambda$ for which $|A|=0$.`,
      parts: [R`$\mathord{A=\begin{pmatrix}\lambda-2&3\\1&\lambda-4\end{pmatrix}}$`, R`$\mathord{A=\begin{pmatrix}\lambda-3&0&0\\0&\lambda-1&2\\0&3&\lambda-2\end{pmatrix}}$`],
      hint: R`Find $|A|$ as a polynomial in $\lambda$, then factor it.`,
      answer: [R`(1) $\lambda=1$ and $\lambda=5$`, R`(2) $\lambda=-1$, $\lambda=3$ and $\lambda=4$`],
      sol: R`
**(1)** $|A|=(\lambda-2)(\lambda-4)-3=\lambda^2-6\lambda+5=(\lambda-1)(\lambda-5)$, which is $0$ for $\lambda=1$ and $\lambda=5$.

**(2)** Expand along row 1, which has one entry that isn't $0$:
$$\begin{aligned}|A|&=(\lambda-3)\big((\lambda-1)(\lambda-2)-6\big)\\&=(\lambda-3)(\lambda^2-3\lambda-4)\\&=(\lambda-3)(\lambda-4)(\lambda+1)\end{aligned}$$
So $\lambda=3$, $\lambda=4$ or $\lambda=-1$.` },
  ],
  // Part 4: inverses
  u6: [
    { id: '1.18', src: 'Inverses of 2 × 2 matrices', added: NOV30,
      stem: R`Find the inverse of each matrix, or show that it has none.`,
      parts: [R`$\begin{pmatrix}5&3\\3&2\end{pmatrix}$`, R`$\begin{pmatrix}4&-2\\3&1\end{pmatrix}$`, R`$\begin{pmatrix}6&4\\9&6\end{pmatrix}$`],
      hint: R`Find $ad-bc$ first. If it isn't $0$, swap $a$ and $d$, change the signs of $b$ and $c$, and divide by $ad-bc$.`,
      answer: [R`(1) $\begin{pmatrix}2&-3\\-3&5\end{pmatrix}$`, R`(2) $\frac{1}{10}\begin{pmatrix}1&2\\-3&4\end{pmatrix}$`, R`(3) None: $ad-bc=36-36=0$`],
      sol: R`
**(1)** $ad-bc=5\cdot2-3\cdot3=1$, so
$$\begin{pmatrix}5&3\\3&2\end{pmatrix}^{-1}=\begin{pmatrix}2&-3\\-3&5\end{pmatrix}$$
Check: the top row of the product is $5\cdot2+3\cdot(-3)=1$ and $5\cdot(-3)+3\cdot5=0$, and the bottom row gives $0$ and $1$.

**(2)** $ad-bc=4\cdot1-(-2)\cdot3=4+6=10$, so
$$\begin{pmatrix}4&-2\\3&1\end{pmatrix}^{-1}=\frac{1}{10}\begin{pmatrix}1&2\\-3&4\end{pmatrix}$$
The $-2$ became $+2$: change the sign, whatever it was.

**(3)** $ad-bc=6\cdot6-4\cdot9=0$, so the matrix has no inverse. Its second row is $\frac{3}{2}$ times the first.` },
    { id: '6.1', src: 'Every inverse that exists', added: DEC14,
      stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}2&-1\\0&3\\1&4\end{pmatrix},\quad B=\begin{pmatrix}4&6\\2&3\end{pmatrix}\\[4pt]C=\begin{pmatrix}3&5\\1&2\end{pmatrix},\quad D=\begin{pmatrix}1&2&3\\0&1&1\\1&3&4\end{pmatrix}\end{gathered}$$`,
      parts: [R`Which of them can have an inverse?`, R`Find $|B|$, $|C|$ and $|D|$.`, R`Find every inverse that exists.`],
      hint: R`Only a square matrix with a determinant that isn't $0$ has an inverse. Compare row 3 of $D$ with rows 1 and 2.`,
      answer: [R`(1) $B$, $C$ and $D$ are square; $A$ ($3\times2$) has no inverse`, R`(2) $|B|=0$, $|C|=1$, $|D|=0$`, R`(3) Only $\mathord{C^{-1}=\begin{pmatrix}2&-5\\-1&3\end{pmatrix}}$`],
      sol: R`
**(1)** An inverse needs a square matrix, so $A$, which is $3\times2$, has none. $B$, $C$ and $D$ are square.

**(2)** $|B|=4\cdot3-6\cdot2=0$ (row 1 is twice row 2) and $|C|=3\cdot2-5\cdot1=1$. In $D$, row 3 is row 1 $+$ row 2, so row 3 $-$ row 1 $-$ row 2 is a row of zeros and $|D|=0$.

**(3)** $B$ and $D$ are singular, so only $C$ has an inverse:
$$C^{-1}=\frac{1}{1}\begin{pmatrix}2&-5\\-1&3\end{pmatrix}=\begin{pmatrix}2&-5\\-1&3\end{pmatrix}$$
Check: $\mathord{CC^{-1}=\begin{pmatrix}6-5&-15+15\\2-2&-5+6\end{pmatrix}=I}$.` },
    { id: '6.2', src: 'A 3 × 3 inverse by cofactors', added: DEC14,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&1&0\\1&1&1\\0&2&3\end{pmatrix}}$.`,
      parts: [R`Find $|A|$.`, R`Find the nine cofactors and $\operatorname{adj}A$.`, R`Find $A^{-1}$, and check it.`],
      hint: R`$A^{-1}=\frac{1}{|A|}\operatorname{adj}A$, where $\operatorname{adj}A$ is the matrix of the cofactors $C_{ij}=(-1)^{i+j}M_{ij}$, transposed.`,
      answer: [R`(1) $-1$`, R`(2) $\mathord{\operatorname{adj}A=\begin{pmatrix}1&-3&1\\-3&6&-2\\2&-4&1\end{pmatrix}}$`, R`(3) $\mathord{A^{-1}=\begin{pmatrix}-1&3&-1\\3&-6&2\\-2&4&-1\end{pmatrix}}$`],
      sol: R`
**(1)** Along row 1: $|A|=2(3-2)-1(3-0)+0=2-3=-1$.

**(2)** Each cofactor is the $2\times2$ determinant left over, with the sign of its place:
$$\begin{aligned}&C_{11}=1,\ C_{12}=-3,\ C_{13}=2\\&C_{21}=-3,\ C_{22}=6,\ C_{23}=-4\\&C_{31}=1,\ C_{32}=-2,\ C_{33}=1\end{aligned}$$
For example $C_{12}=-\begin{vmatrix}1&1\\0&3\end{vmatrix}=-3$ and $C_{23}=-\begin{vmatrix}2&1\\0&2\end{vmatrix}=-4$. The cofactors of row $i$ make column $i$ of the adjugate:
$$\operatorname{adj}A=\begin{pmatrix}1&-3&1\\-3&6&-2\\2&-4&1\end{pmatrix}$$

**(3)** Divide by $|A|=-1$:
$$A^{-1}=\begin{pmatrix}-1&3&-1\\3&-6&2\\-2&4&-1\end{pmatrix}$$
Check row 1 of $AA^{-1}$: $(-2+3,\ 6-6,\ -2+2)=(1,0,0)$, and the other rows give $(0,1,0)$ and $(0,0,1)$.` },
    { id: '6.3', src: 'A 3 × 3 inverse by row reduction', added: DEC14,
      stem: R`Let $\mathord{B=\begin{pmatrix}1&2&1\\1&3&2\\2&4&3\end{pmatrix}}$.`,
      parts: [R`Find $B^{-1}$ by row reducing $(B\mid I)$.`, R`Use it to solve $B\mathbf x=\begin{pmatrix}1\\0\\2\end{pmatrix}$.`],
      hint: R`Clear column 1 under the first $1$, then work upwards from the last row. Do each operation on both halves.`,
      answer: [R`(1) $\begin{pmatrix}1&-2&1\\1&1&-1\\-2&0&1\end{pmatrix}$`, R`(2) $\mathbf x=(3,-1,0)$`],
      sol: R`
**(1)** Row 2 $-$ row 1 and row 3 $-\,2\times$ row 1:
$$\left(\begin{array}{ccc|ccc}1&2&1&1&0&0\\0&1&1&-1&1&0\\0&0&1&-2&0&1\end{array}\right)$$
Row 2 $-$ row 3 and row 1 $-$ row 3:
$$\left(\begin{array}{ccc|ccc}1&2&0&3&0&-1\\0&1&0&1&1&-1\\0&0&1&-2&0&1\end{array}\right)$$
Row 1 $-\,2\times$ row 2:
$$\left(\begin{array}{ccc|ccc}1&0&0&1&-2&1\\0&1&0&1&1&-1\\0&0&1&-2&0&1\end{array}\right)$$
The left half is $I$, so the right half is $B^{-1}$.

**(2)** $\mathbf x=B^{-1}\mathbf b=(1+0+2,\ 1+0-2,\ -2+0+2)=(3,-1,0)$. Check: $B\mathbf x=(3-2,\ 3-3,\ 6-4)=(1,0,2)$.` },
    { id: '1.21', src: 'The inverse of a product', added: NOV30,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&2\\1&3\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}2&1\\3&2\end{pmatrix}}$.`,
      parts: [R`Find $A^{-1}$ and $B^{-1}$.`, R`Find $(AB)^{-1}$ in two ways: from $AB$, and as $B^{-1}A^{-1}$.`, R`Is $A^{-1}B^{-1}$ the same matrix?`, R`Find $(A^T)^{-1}$.`],
      hint: R`Both determinants are $1$. For (4), use $(A^T)^{-1}=(A^{-1})^T$.`,
      answer: [R`(1) $\mathord{A^{-1}=\begin{pmatrix}3&-2\\-1&1\end{pmatrix}}$, $\mathord{B^{-1}=\begin{pmatrix}2&-1\\-3&2\end{pmatrix}}$`, R`(2) $\begin{pmatrix}7&-5\\-11&8\end{pmatrix}$`,
               R`(3) No: $\mathord{A^{-1}B^{-1}=\begin{pmatrix}12&-7\\-5&3\end{pmatrix}}$`, R`(4) $\begin{pmatrix}3&-1\\-2&1\end{pmatrix}$`],
      sol: R`
**(1)** $ad-bc$ is $3-2=1$ for $A$ and $4-3=1$ for $B$, so
$$\begin{gathered}A^{-1}=\begin{pmatrix}3&-2\\-1&1\end{pmatrix}\\B^{-1}=\begin{pmatrix}2&-1\\-3&2\end{pmatrix}\end{gathered}$$

**(2)** First way: $\mathord{AB=\begin{pmatrix}8&5\\11&7\end{pmatrix}}$, with $ad-bc=56-55=1$, so $\mathord{(AB)^{-1}=\begin{pmatrix}7&-5\\-11&8\end{pmatrix}}$. Second way, in the reversed order:
$$\begin{aligned}B^{-1}A^{-1}&=\begin{pmatrix}2&-1\\-3&2\end{pmatrix}\begin{pmatrix}3&-2\\-1&1\end{pmatrix}\\&=\begin{pmatrix}7&-5\\-11&8\end{pmatrix}\end{aligned}$$
The same matrix.

**(3)** In the order of the letters:
$$A^{-1}B^{-1}=\begin{pmatrix}12&-7\\-5&3\end{pmatrix}$$
That isn't $(AB)^{-1}$: the order has to reverse.

**(4)** $(A^T)^{-1}$ is the transpose of $A^{-1}$:
$$(A^T)^{-1}=(A^{-1})^T=\begin{pmatrix}3&-1\\-2&1\end{pmatrix}$$
The formula agrees: $\mathord{A^T=\begin{pmatrix}1&1\\2&3\end{pmatrix}}$ has $ad-bc=1$, and swapping and changing signs gives the same matrix.` },
    { id: '1.19', src: 'Solve a system with the inverse', added: NOV30,
      stem: R`Write the system $3x+2y=1$, $4x+3y=2$ as $A\mathbf x=\mathbf b$.`,
      parts: [R`Find $A^{-1}$.`, R`Solve the system with $A^{-1}$.`, R`Solve $3x+2y=0$, $4x+3y=5$ with the same $A^{-1}$.`],
      hint: R`$A$ holds the coefficients. Then $\mathbf x=A^{-1}\mathbf b$, with $A^{-1}$ on the left.`,
      answer: [R`(1) $\mathord{A^{-1}=\begin{pmatrix}3&-2\\-4&3\end{pmatrix}}$`, R`(2) $x=-1$, $y=2$`, R`(3) $x=-10$, $y=15$`],
      sol: R`
**(1)** $\mathord{A=\begin{pmatrix}3&2\\4&3\end{pmatrix}}$, $\mathord{\mathbf x=\begin{pmatrix}x\\y\end{pmatrix}}$ and $\mathord{\mathbf b=\begin{pmatrix}1\\2\end{pmatrix}}$. With $ad-bc=9-8=1$,
$$A^{-1}=\begin{pmatrix}3&-2\\-4&3\end{pmatrix}$$

**(2)** Multiply both sides by $A^{-1}$ on the left:
$$\mathbf x=A^{-1}\mathbf b=\begin{pmatrix}3\cdot1-2\cdot2\\-4\cdot1+3\cdot2\end{pmatrix}=\begin{pmatrix}-1\\2\end{pmatrix}$$
So $x=-1$ and $y=2$. Check: $3\cdot(-1)+2\cdot2=1$ and $4\cdot(-1)+3\cdot2=2$.

**(3)** Only $\mathbf b$ changes:
$$\mathbf x=A^{-1}\begin{pmatrix}0\\5\end{pmatrix}=\begin{pmatrix}-10\\15\end{pmatrix}$$
Once $A^{-1}$ is known, each new right-hand side costs one product.` },
    { id: '1.20', src: 'AX = B and XA = B', added: NOV30,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&1\\1&1\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}3&0\\1&2\end{pmatrix}}$. Find the matrix $X$ with`,
      parts: [R`$AX=B$`, R`$XA=B$`],
      hint: R`Find $A^{-1}$ first, then multiply by it on the side where $A$ stands: $X=A^{-1}B$ or $X=BA^{-1}$.`,
      answer: [R`(1) $\begin{pmatrix}2&-2\\-1&4\end{pmatrix}$`, R`(2) $\begin{pmatrix}3&-3\\-1&3\end{pmatrix}$`],
      sol: R`
**(1)** $ad-bc=2-1=1$, so $\mathord{A^{-1}=\begin{pmatrix}1&-1\\-1&2\end{pmatrix}}$. $A$ stands on the left of $X$, so multiply both sides on the left by $A^{-1}$:
$$\begin{aligned}X=A^{-1}B&=\begin{pmatrix}1&-1\\-1&2\end{pmatrix}\begin{pmatrix}3&0\\1&2\end{pmatrix}\\&=\begin{pmatrix}2&-2\\-1&4\end{pmatrix}\end{aligned}$$

**(2)** Now $A$ stands on the right of $X$, so multiply on the right:
$$\begin{aligned}X=BA^{-1}&=\begin{pmatrix}3&0\\1&2\end{pmatrix}\begin{pmatrix}1&-1\\-1&2\end{pmatrix}\\&=\begin{pmatrix}3&-3\\-1&3\end{pmatrix}\end{aligned}$$
The two answers differ, because $A^{-1}B\ne BA^{-1}$. Check: $\mathord{\begin{pmatrix}3&-3\\-1&3\end{pmatrix}\begin{pmatrix}2&1\\1&1\end{pmatrix}=\begin{pmatrix}3&0\\1&2\end{pmatrix}}$.` },
    { id: '6.4', src: 'Elementary matrices', added: DEC18,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&1\\4&3\end{pmatrix}}$.`,
      parts: [R`Write the $3\times3$ elementary matrix $E$ that adds $3$ times row 1 to row 3, and $E^{-1}$.`, R`Find elementary matrices $E_1$, $E_2$ and $E_3$ with $E_3E_2E_1A=I$.`, R`Find $A^{-1}$ from them.`],
      hint: R`Each elementary matrix is its row operation done to $I$. Reduce $A$: clear below the first pivot, then above the second, then scale.`,
      answer: [R`(1) $\mathord{E=\begin{pmatrix}1&0&0\\0&1&0\\3&0&1\end{pmatrix}}$, $\mathord{E^{-1}=\begin{pmatrix}1&0&0\\0&1&0\\-3&0&1\end{pmatrix}}$`, R`(2) For example $\mathord{E_1=\begin{pmatrix}1&0\\-2&1\end{pmatrix}}$, $\mathord{E_2=\begin{pmatrix}1&-1\\0&1\end{pmatrix}}$, $\mathord{E_3=\begin{pmatrix}\frac{1}{2}&0\\0&1\end{pmatrix}}$`, R`(3) $\mathord{A^{-1}=\begin{pmatrix}\frac{3}{2}&-\frac{1}{2}\\-2&1\end{pmatrix}}$`],
      sol: R`
**(1)** Do the operation to $I$: row 3 gets $3$ times row 1, a $3$ in row 3, column 1. Its inverse subtracts it again:
$$\begin{gathered}E=\begin{pmatrix}1&0&0\\0&1&0\\3&0&1\end{pmatrix}\\E^{-1}=\begin{pmatrix}1&0&0\\0&1&0\\-3&0&1\end{pmatrix}\end{gathered}$$

**(2)** Row 2 $-\,2\times$ row 1, then row 1 $-$ row 2, then row 1 $\times\frac{1}{2}$, each done to $I$:
$$\begin{gathered}E_1=\begin{pmatrix}1&0\\-2&1\end{pmatrix},\quad E_1A=\begin{pmatrix}2&1\\0&1\end{pmatrix}\\E_2=\begin{pmatrix}1&-1\\0&1\end{pmatrix},\quad E_2E_1A=\begin{pmatrix}2&0\\0&1\end{pmatrix}\\E_3=\begin{pmatrix}\frac{1}{2}&0\\0&1\end{pmatrix},\quad E_3E_2E_1A=I\end{gathered}$$

**(3)** $A^{-1}=E_3E_2E_1$, with $\mathord{E_2E_1=\begin{pmatrix}3&-1\\-2&1\end{pmatrix}}$:
$$A^{-1}=\begin{pmatrix}\frac{3}{2}&-\frac{1}{2}\\-2&1\end{pmatrix}$$
The $2\times2$ formula agrees: $\frac{1}{2}\begin{pmatrix}3&-1\\-4&2\end{pmatrix}$.` },
    { id: '6.5', src: 'An inverse by column operations', added: DEC18,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&2\\3&5\end{pmatrix}}$.`,
      parts: [R`Find $A^{-1}$ by column operations on $A$ written above $I$.`],
      hint: R`Clear the top row with column operations until the top half is $I$; every operation acts on the whole column.`,
      answer: [R`$\mathord{A^{-1}=\begin{pmatrix}-5&2\\3&-1\end{pmatrix}}$`],
      sol: R`
**(1)** Column 2 $-\,2\times$ column 1, then column 2 $\times(-1)$, then column 1 $-\,3\times$ column 2:
$$\begin{aligned}\begin{pmatrix}1&2\\3&5\\1&0\\0&1\end{pmatrix}&\to\begin{pmatrix}1&0\\3&-1\\1&-2\\0&1\end{pmatrix}\\&\to\begin{pmatrix}1&0\\3&1\\1&2\\0&-1\end{pmatrix}\\&\to\begin{pmatrix}1&0\\0&1\\-5&2\\3&-1\end{pmatrix}\end{aligned}$$

**(2)** The top half is $I$, so the bottom half is $A^{-1}$. Check: $\begin{pmatrix}1&2\\3&5\end{pmatrix}\begin{pmatrix}-5&2\\3&-1\end{pmatrix}=I$, and the $2\times2$ formula gives $\frac{1}{-1}\begin{pmatrix}5&-2\\-3&1\end{pmatrix}$, the same.` },
  ],
  // Part 5: the Cayley–Hamilton theorem
  u7: [
    { id: '1.31', src: 'The Cayley–Hamilton theorem', added: DEC10,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&1\\-1&3\end{pmatrix}}$.`,
      parts: [R`Write the Cayley–Hamilton equation for $A$.`, R`Write $A^3$ as $rA+sI$, and find it.`, R`Use (1) to find $A^{-1}$.`],
      hint: R`$A^2-(a+d)A+(ad-bc)I=O$. Then $A^2=(a+d)A-(ad-bc)I$, and $A^3=A\cdot A^2$.`,
      answer: [R`(1) $A^2-5A+7I=O$`, R`(2) $\mathord{A^3=18A-35I=\begin{pmatrix}1&18\\-18&19\end{pmatrix}}$`, R`(3) $\mathord{A^{-1}=\frac{1}{7}(5I-A)=\frac{1}{7}\begin{pmatrix}3&-1\\1&2\end{pmatrix}}$`],
      sol: R`
**(1)** $a+d=2+3=5$ and $ad-bc=6+1=7$, so $A^2-5A+7I=O$. Check: $\mathord{A^2=\begin{pmatrix}3&5\\-5&8\end{pmatrix}}$, and $3-10+7=0$, $5-5=0$, $-5+5=0$, $8-15+7=0$.

**(2)** From (1), $A^2=5A-7I$. Multiply by $A$:
$$\begin{aligned}A^3&=5A^2-7A=5(5A-7I)-7A\\&=18A-35I=\begin{pmatrix}1&18\\-18&19\end{pmatrix}\end{aligned}$$

**(3)** (1) gives $A(5I-A)=7I$, so
$$A^{-1}=\frac{1}{7}(5I-A)=\frac{1}{7}\begin{pmatrix}3&-1\\1&2\end{pmatrix}$$
the same as the $2\times2$ formula with $|A|=7$.` },
    { id: '1.22', src: 'A matrix polynomial', added: NOV30,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&2\\3&0\end{pmatrix}}$ and $p(x)=x^2-x-6$.`,
      parts: [R`Calculate $p(A)$.`, R`Use (1) to write $A^{-1}$ with $A$ and $I$, and find it.`],
      hint: R`$p(A)=A^2-A-6I$: the constant becomes a multiple of $I$. For (2), write the result of (1) as $A(\dots)=I$.`,
      answer: [R`(1) $p(A)=O$, the zero matrix`, R`(2) $\mathord{A^{-1}=\frac{1}{6}(A-I)=\frac{1}{6}\begin{pmatrix}0&2\\3&-1\end{pmatrix}}$`],
      sol: R`
**(1)** First $\mathord{A^2=\begin{pmatrix}7&2\\3&6\end{pmatrix}}$. Then
$$\begin{aligned}p(A)&=A^2-A-6I\\&=\begin{pmatrix}7-1-6&2-2-0\\3-3-0&6-0-6\end{pmatrix}\\&=\begin{pmatrix}0&0\\0&0\end{pmatrix}\end{aligned}$$

**(2)** By (1), $A^2-A=6I$, so $A(A-I)=6I$, that is $A\cdot\frac{1}{6}(A-I)=I$. The other order gives $I$ too, since $A$ and $A-I$ commute. So
$$A^{-1}=\frac{1}{6}(A-I)=\frac{1}{6}\begin{pmatrix}0&2\\3&-1\end{pmatrix}$$
The $2\times2$ formula agrees: $ad-bc=-6$, and $\frac{1}{-6}\begin{pmatrix}0&-2\\-3&1\end{pmatrix}$ is the same matrix.` },
    { id: '1.32', src: 'A polynomial in A', added: DEC10,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&2\\2&-2\end{pmatrix}}$.`,
      parts: [R`Write the Cayley–Hamilton equation for $A$.`, R`Calculate $A^4+A^3-5A^2+2A+I$ by use of (1).`],
      hint: R`Divide $x^4+x^3-5x^2+2x+1$ by $x^2+x-6$ and keep the remainder.`,
      answer: [R`(1) $A^2+A-6I=O$`, R`(2) $\mathord{A+7I=\begin{pmatrix}8&2\\2&5\end{pmatrix}}$`],
      sol: R`
**(1)** $a+d=-1$ and $ad-bc=-2-4=-6$, so $A^2-(-1)A+(-6)I=A^2+A-6I=O$.

**(2)** Divide:
$$\begin{aligned}&x^4+x^3-5x^2+2x+1\\&=(x^2+x-6)(x^2+1)+x+7\end{aligned}$$
At $A$ the bracket is $O$, so the answer is the remainder:
$$A+7I=\begin{pmatrix}8&2\\2&5\end{pmatrix}$$` },
    { id: '7.1', src: 'When A² = O', added: DEC18,
      stem: R`Use the Cayley–Hamilton theorem, or multiply out.`,
      parts: [R`Find $x$ and $y$ with $A^2=O$ for $\mathord{A=\begin{pmatrix}2&4\\x&y\end{pmatrix}}$.`, R`For which $k$ does $\mathord{B=\begin{pmatrix}k&1\\-9&-k\end{pmatrix}}$ have $B^2=O$?`],
      hint: R`A $2\times2$ matrix has $A^2=O$ exactly when the sum of its diagonal and its determinant are both $0$.`,
      answer: [R`(1) $x=-1$, $y=-2$`, R`(2) $k=3$ and $k=-3$`],
      sol: R`
**(1)** By the theorem, $A^2=O$ needs $2+y=0$ (the sum of the diagonal) and $2y-4x=0$ (the determinant): $y=-2$ and $x=-1$. Check by multiplying out:
$$A^2=\begin{pmatrix}4+4x&8+4y\\2x+xy&4x+y^2\end{pmatrix}=O$$
at $x=-1$, $y=-2$.

**(2)** The sum of the diagonal is $k-k=0$ for every $k$, and $|B|=-k^2+9$, which is $0$ for $k=\pm3$. In fact $B^2=(k^2-9)I$; for example
$$\begin{aligned}&\begin{pmatrix}3&1\\-9&-3\end{pmatrix}^2\\&=\begin{pmatrix}9-9&3-3\\-27+27&-9+9\end{pmatrix}=O\end{aligned}$$` },
  ],
  // Part 6: linear transformations
  u8: [
    { id: '1.30', src: 'A linear T from two images', added: NOV30,
      stem: R`$T:\mathbb{R}^2\to\mathbb{R}^2$ is linear, with $T(1,1)=(3,1)$ and $T(1,-1)=(1,5)$.`,
      parts: [R`Find $T(\mathbf e_1)$ and $T(\mathbf e_2)$.`, R`Find the standard matrix $[T]$.`, R`Find $T(4,2)$.`],
      hint: R`$\mathbf e_1=\frac{1}{2}(1,1)+\frac{1}{2}(1,-1)$ and $\mathbf e_2=\frac{1}{2}(1,1)-\frac{1}{2}(1,-1)$. A linear $T$ keeps sums and multiples.`,
      answer: [R`(1) $T(\mathbf e_1)=(2,3)$, $T(\mathbf e_2)=(1,-2)$`, R`(2) $\begin{pmatrix}2&1\\3&-2\end{pmatrix}$`, R`(3) $(10,8)$`],
      sol: R`
**(1)** $\mathbf e_1=\frac{1}{2}(1,1)+\frac{1}{2}(1,-1)$, so by linearity
$$T(\mathbf e_1)=\frac{1}{2}(3,1)+\frac{1}{2}(1,5)=(2,3)$$
and $\mathbf e_2=\frac{1}{2}(1,1)-\frac{1}{2}(1,-1)$ gives
$$T(\mathbf e_2)=\frac{1}{2}(3,1)-\frac{1}{2}(1,5)=(1,-2)$$

**(2)** The images are the columns:
$$[T]=\begin{pmatrix}2&1\\3&-2\end{pmatrix}$$
Check: it sends $(1,1)$ to $(2+1,3-2)=(3,1)$ and $(1,-1)$ to $(2-1,3+2)=(1,5)$.

**(3)** $T(4,2)=(2\cdot4+1\cdot2,\ 3\cdot4-2\cdot2)=(10,8)$. Or, without $[T]$: $(4,2)=3(1,1)+(1,-1)$, so $T(4,2)=3(3,1)+(1,5)=(10,8)$.` },
    { id: '8.1', src: 'A map from two points, with unknowns', added: DEC14,
      stem: R`A linear transformation $f$ of the $xy$-plane moves $\mathrm P(1,2)$ and $\mathrm Q(3,1)$ to $\mathrm P'(5,a)$ and $\mathrm Q'(b,7)$.`,
      parts: [R`The point $\mathrm R$ with $\overrightarrow{\mathrm{OR}}=2\overrightarrow{\mathrm{OP}}+\overrightarrow{\mathrm{OQ}}$ moves to $\mathrm R'(15,5)$. Find $\mathrm R$, $a$ and $b$.`, R`Find the representation matrix $A$ of $f$.`, R`Find the point $\mathrm S$ that $f$ moves to $\mathrm S'(4,4)$.`],
      hint: R`A linear map keeps combinations: $\mathrm R'=2\mathrm P'+\mathrm Q'$. Then $A=M'M^{-1}$ with the points as columns.`,
      answer: [R`(1) $\mathrm R(5,5)$, $a=-1$, $b=5$`, R`(2) $\begin{pmatrix}1&2\\3&-2\end{pmatrix}$`, R`(3) $\mathrm S(2,1)$`],
      sol: R`
**(1)** $\mathrm R=2(1,2)+(3,1)=(5,5)$. By linearity $\mathrm R'=2\mathrm P'+\mathrm Q'=(10+b,\ 2a+7)$, and this is $(15,5)$: $b=5$ and $a=-1$.

**(2)** $AM=M'$ with the points as columns:
$$M=\begin{pmatrix}1&3\\2&1\end{pmatrix},\quad M'=\begin{pmatrix}5&5\\-1&7\end{pmatrix}$$
$|M|=1-6=-5$, so $\mathord{M^{-1}=\frac{1}{5}\begin{pmatrix}-1&3\\2&-1\end{pmatrix}}$ and
$$\begin{aligned}A=M'M^{-1}&=\frac{1}{5}\begin{pmatrix}-5+10&15-5\\1+14&-3-7\end{pmatrix}\\&=\begin{pmatrix}1&2\\3&-2\end{pmatrix}\end{aligned}$$
Check: $A\mathrm P=(1+4,\ 3-4)=(5,-1)$ and $A\mathrm Q=(3+2,\ 9-2)=(5,7)$.

**(3)** Solve $A\mathrm S=\mathrm S'$. $|A|=-2-6=-8$, so
$$\begin{aligned}A^{-1}&=\frac{1}{8}\begin{pmatrix}2&2\\3&-1\end{pmatrix}\\\mathrm S&=A^{-1}\begin{pmatrix}4\\4\end{pmatrix}=\begin{pmatrix}2\\1\end{pmatrix}\end{aligned}$$
Check: $A(2,1)=(2+2,\ 6-2)=(4,4)$.` },
    { id: '8.2', src: 'Rotations', added: DEC14,
      stem: R`The rotations here are about the origin $\mathrm O$, anticlockwise.`,
      parts: [R`Write the matrix of the rotation through $120^\circ$.`, R`Rotate the point $(2,-4)$ through $120^\circ$.`, R`Which point does the rotation through $120^\circ$ move to $(-1,\sqrt3)$?`, R`A map $f$ with the matrix $\mathord{A=\begin{pmatrix}1&1\\0&2\end{pmatrix}}$ is followed by the rotation through $90^\circ$. Find the matrix of the two together, and the image of $(1,1)$.`],
      hint: R`$\cos120^\circ=-\frac{1}{2}$ and $\sin120^\circ=\frac{\sqrt3}{2}$. Turning back is the inverse, $R_\theta^{-1}=R_\theta^T$. The map applied first stands on the right.`,
      answer: [R`(1) $\frac{1}{2}\begin{pmatrix}-1&-\sqrt3\\\sqrt3&-1\end{pmatrix}$`, R`(2) $(-1+2\sqrt3,\ 2+\sqrt3)$`, R`(3) $(2,0)$`, R`(4) $\mathord{R_{90^\circ}A=\begin{pmatrix}0&-2\\1&1\end{pmatrix}}$, and $(1,1)$ goes to $(-2,2)$`],
      sol: R`
**(1)** Put $\cos120^\circ=-\frac{1}{2}$ and $\sin120^\circ=\frac{\sqrt3}{2}$ into $R_\theta$:
$$\begin{aligned}R_{120^\circ}&=\begin{pmatrix}-\frac{1}{2}&-\frac{\sqrt3}{2}\\\frac{\sqrt3}{2}&-\frac{1}{2}\end{pmatrix}\\&=\frac{1}{2}\begin{pmatrix}-1&-\sqrt3\\\sqrt3&-1\end{pmatrix}\end{aligned}$$

**(2)** Multiply the column:
$$\begin{aligned}&\frac{1}{2}\begin{pmatrix}-1&-\sqrt3\\\sqrt3&-1\end{pmatrix}\begin{pmatrix}2\\-4\end{pmatrix}\\&=\frac{1}{2}\begin{pmatrix}-2+4\sqrt3\\2\sqrt3+4\end{pmatrix}=\begin{pmatrix}-1+2\sqrt3\\2+\sqrt3\end{pmatrix}\end{aligned}$$

**(3)** Turn back with $R_{120^\circ}^{-1}=R_{120^\circ}^T$:
$$\begin{aligned}&\frac{1}{2}\begin{pmatrix}-1&\sqrt3\\-\sqrt3&-1\end{pmatrix}\begin{pmatrix}-1\\\sqrt3\end{pmatrix}\\&=\frac{1}{2}\begin{pmatrix}1+3\\\sqrt3-\sqrt3\end{pmatrix}=\begin{pmatrix}2\\0\end{pmatrix}\end{aligned}$$
Check: $(2,0)$ is at distance $2$ on the positive $x$-axis, and a turn of $120^\circ$ takes it to $(2\cos120^\circ,\ 2\sin120^\circ)=(-1,\sqrt3)$.

**(4)** $\mathord{R_{90^\circ}=\begin{pmatrix}0&-1\\1&0\end{pmatrix}}$, and $f$ comes first, so it stands on the right:
$$\begin{aligned}R_{90^\circ}A&=\begin{pmatrix}0&-1\\1&0\end{pmatrix}\begin{pmatrix}1&1\\0&2\end{pmatrix}\\&=\begin{pmatrix}0&-2\\1&1\end{pmatrix}\end{aligned}$$
It sends $(1,1)$ to $(0-2,\ 1+1)=(-2,2)$: $f$ gives $(2,2)$, and the quarter turn takes $(2,2)$ to $(-2,2)$.` },
    { id: '8.3', src: 'An orthogonal map keeps lengths', added: DEC14,
      stem: R`A linear transformation of space has the matrix
$$A=\frac{1}{3}\begin{pmatrix}2&-2&1\\1&2&2\\2&1&-2\end{pmatrix}$$`,
      parts: [R`Show that $A$ is orthogonal.`, R`$A$ moves $\mathrm S(1,2,2)$ and $\mathrm T(3,0,1)$ to $\mathrm S'$ and $\mathrm T'$. Find the length of $\mathrm S'\mathrm T'$ without finding $\mathrm S'$ and $\mathrm T'$.`, R`Find $\mathrm S'$ and $\mathrm T'$, and check (2).`],
      hint: R`$A^TA=I$ says the columns have length $1$ and are at right angles. An orthogonal matrix keeps lengths: $|A\mathbf x|=|\mathbf x|$.`,
      answer: [R`(1) $A^TA=I$`, R`(2) $3$`, R`(3) $\mathrm S'(0,3,0)$, $\mathrm T'\big(\frac{7}{3},\frac{5}{3},\frac{4}{3}\big)$`],
      sol: R`
**(1)** The columns of $3A$ are $(2,1,2)$, $(-2,2,1)$ and $(1,2,-2)$. Each has length $3$, as $4+1+4=9$, and each two of them are at right angles: $-4+2+2=0$, $2+2-4=0$ and $-2+4-2=0$. So the columns of $A$ have length $1$ and $A^TA=I$.

**(2)** $\overrightarrow{\mathrm S'\mathrm T'}=A\mathrm T-A\mathrm S=A(\mathrm T-\mathrm S)$, and $A$ keeps lengths, so
$$\begin{aligned}|\mathrm S'\mathrm T'|&=|\mathrm{ST}|=|(2,-2,-1)|\\&=\sqrt{4+4+1}=3\end{aligned}$$

**(3)** $\mathrm S'=A\mathrm S=\frac{1}{3}(2-4+2,\ 1+4+4,\ 2+2-4)=(0,3,0)$ and $\mathrm T'=A\mathrm T=\frac{1}{3}(6+0+1,\ 3+0+2,\ 6+0-2)=\big(\frac{7}{3},\frac{5}{3},\frac{4}{3}\big)$. Then $\overrightarrow{\mathrm S'\mathrm T'}=\big(\frac{7}{3},-\frac{4}{3},\frac{4}{3}\big)$, of length $\frac{1}{3}\sqrt{49+16+16}=\frac{9}{3}=3$.` },
    { id: '1.27', src: 'The standard matrix from a formula', added: NOV30,
      stem: R`Let $T:\mathbb{R}^2\to\mathbb{R}^3$ be $T(x_1,x_2)=(x_1-2x_2,\ 3x_1,\ x_1+x_2)$.`,
      parts: [R`Find the standard matrix $[T]$.`, R`Find $T(2,-1)$ with $[T]$, and check it with the formula.`],
      hint: R`Its columns are $T(\mathbf e_1)=T(1,0)$ and $T(\mathbf e_2)=T(0,1)$. Each row holds the coefficients of $x_1$ and $x_2$ in one line of the formula.`,
      answer: [R`(1) $\begin{pmatrix}1&-2\\3&0\\1&1\end{pmatrix}$`, R`(2) $(4,6,1)$`],
      sol: R`
**(1)** $T(1,0)=(1,3,1)$ and $T(0,1)=(-2,0,1)$. These are the columns:
$$[T]=\begin{pmatrix}1&-2\\3&0\\1&1\end{pmatrix}$$
A line with no $x_2$, such as $3x_1$, gets a $0$ in the $x_2$ column.

**(2)** As a column:
$$[T]\begin{pmatrix}2\\-1\end{pmatrix}=\begin{pmatrix}2+2\\6+0\\2-1\end{pmatrix}=\begin{pmatrix}4\\6\\1\end{pmatrix}$$
The formula gives the same: $2-2\cdot(-1)=4$, $3\cdot2=6$ and $2+(-1)=1$.` },
    { id: '8.4', src: 'Rotation with scaling', added: DEC18,
      stem: R`Let $\mathord{A=\begin{pmatrix}\sqrt3&-1\\1&\sqrt3\end{pmatrix}}$.`,
      parts: [R`Write $A$ as $rR_\theta$.`, R`Find the image of the point $(2,0)$.`, R`Find $A^6$.`],
      hint: R`$A$ has the form $\begin{pmatrix}a&-b\\b&a\end{pmatrix}$: $r=\sqrt{a^2+b^2}$, $\cos\theta=\frac{a}{r}$ and $\sin\theta=\frac{b}{r}$.`,
      answer: [R`(1) $A=2R_{30^\circ}$`, R`(2) $(2\sqrt3,\ 2)$`, R`(3) $A^6=2^6R_{180^\circ}=-64I$`],
      sol: R`
**(1)** Here $a=\sqrt3$ and $b=1$: $r=\sqrt{3+1}=2$, $\cos\theta=\frac{\sqrt3}{2}$ and $\sin\theta=\frac{1}{2}$, so $\theta=30^\circ$ and $A=2R_{30^\circ}$.

**(2)** $A\begin{pmatrix}2\\0\end{pmatrix}=\begin{pmatrix}2\sqrt3\\2\end{pmatrix}$: the point turns through $30^\circ$ and its distance from $\mathrm O$ doubles, from $2$ to $4$.

**(3)** $A^6=2^6R_{30^\circ}^{\,6}=64R_{180^\circ}$, and $R_{180^\circ}=-I$, so $A^6=-64I$.` },
    { id: '8.5', src: 'Two rotations', added: DEC18,
      stem: R`Use $R_\alpha R_\beta=R_{\alpha+\beta}$.`,
      parts: [R`Multiply $R_{30^\circ}R_{60^\circ}$ with the exact values, and compare it with $R_{90^\circ}$.`, R`Find the smallest $n\ge1$ with $R_{45^\circ}^{\,n}=I$.`, R`Find $R_{120^\circ}^{\,5}$.`],
      hint: R`$\cos30^\circ=\sin60^\circ=\frac{\sqrt3}{2}$ and $\sin30^\circ=\cos60^\circ=\frac{1}{2}$. Powers add angles.`,
      answer: [R`(1) $\mathord{\begin{pmatrix}0&-1\\1&0\end{pmatrix}}=R_{90^\circ}$`, R`(2) $n=8$`, R`(3) $\mathord{R_{240^\circ}=\frac{1}{2}\begin{pmatrix}-1&\sqrt3\\-\sqrt3&-1\end{pmatrix}}$`],
      sol: R`
**(1)**
$$\begin{aligned}&\frac{1}{2}\begin{pmatrix}\sqrt3&-1\\1&\sqrt3\end{pmatrix}\cdot\frac{1}{2}\begin{pmatrix}1&-\sqrt3\\\sqrt3&1\end{pmatrix}\\&=\frac{1}{4}\begin{pmatrix}\sqrt3-\sqrt3&-3-1\\1+3&-\sqrt3+\sqrt3\end{pmatrix}\\&=\begin{pmatrix}0&-1\\1&0\end{pmatrix}=R_{90^\circ}\end{aligned}$$
The angles add, $30^\circ+60^\circ=90^\circ$: written out entry by entry, this is the addition theorem.

**(2)** $R_{45^\circ}^{\,n}=R_{45n^\circ}$, which is $I$ when $45n$ is a multiple of $360$: the smallest is $n=8$.

**(3)** $R_{120^\circ}^{\,5}=R_{600^\circ}=R_{240^\circ}$, since $600-360=240$, with $\cos240^\circ=-\frac{1}{2}$ and $\sin240^\circ=-\frac{\sqrt3}{2}$:
$$R_{240^\circ}=\frac{1}{2}\begin{pmatrix}-1&\sqrt3\\-\sqrt3&-1\end{pmatrix}$$` },
  ],
  // Part 7: simultaneous linear equations (new, 14 Dec, before Classes 47–52)
  u3: [
    { id: '3.1', src: 'Matrix form, then elimination', added: DEC14,
      stem: R`Solve
$$\begin{cases}x+2y-z=3\\2x+3y+z=7\\-x+y+2z=4\end{cases}$$`,
      parts: [R`Write the equations as $A\mathbf x=\mathbf b$, and write the augmented matrix.`, R`Reduce the augmented matrix to a row echelon form.`, R`Find the roots.`, R`Find $|A|$ from the row echelon form.`],
      hint: R`Clear column 1 with row 1, then column 2 with row 2. Then solve from the last row up.`,
      answer: [R`(1) $\mathord{A=\begin{pmatrix}1&2&-1\\2&3&1\\-1&1&2\end{pmatrix}}$, $\mathbf x=(x,y,z)^T$, $\mathbf b=(3,7,4)^T$`, R`(2) $\left(\begin{array}{ccc|c}1&2&-1&3\\0&-1&3&1\\0&0&10&10\end{array}\right)$`, R`(3) $x=0$, $y=2$, $z=1$`, R`(4) $-10$`],
      sol: R`
**(1)** The coefficients make $A$, the unknowns $\mathbf x$ and the constants $\mathbf b$:
$$\begin{pmatrix}1&2&-1\\2&3&1\\-1&1&2\end{pmatrix}\begin{pmatrix}x\\y\\z\end{pmatrix}=\begin{pmatrix}3\\7\\4\end{pmatrix}$$
and the augmented matrix is
$$(A\mid\mathbf b)=\left(\begin{array}{ccc|c}1&2&-1&3\\2&3&1&7\\-1&1&2&4\end{array}\right)$$

**(2)** Row 2 $-\,2\times$ row 1 and row 3 $+$ row 1:
$$\left(\begin{array}{ccc|c}1&2&-1&3\\0&-1&3&1\\0&3&1&7\end{array}\right)$$
Then row 3 $+\,3\times$ row 2:
$$\left(\begin{array}{ccc|c}1&2&-1&3\\0&-1&3&1\\0&0&10&10\end{array}\right)$$

**(3)** From the bottom: $10z=10$, so $z=1$; $-y+3z=1$, so $y=2$; $x+2y-z=3$, so $x=0$. Check in the second and third equations: $0+6+1=7$ and $0+2+2=4$.

**(4)** Only the third row operation was used, so $|A|$ is the product of the pivots: $1\cdot(-1)\cdot10=-10$. Every column has a pivot, so the roots are unique, as $|A|\ne0$ says.` },
    { id: '3.2', src: 'Roots with parameters', added: DEC14,
      stem: R`Solve
$$\begin{cases}x_1+2x_2-x_3+x_4=1\\2x_1+4x_2-x_3+3x_4=4\\-x_1-2x_2+3x_3+x_4=3\end{cases}$$`,
      parts: [R`Reduce the augmented matrix to a row echelon form, and find $\operatorname{rank}A$ and $\operatorname{rank}(A\mid\mathbf b)$.`, R`Write the roots with parameters.`],
      hint: R`The unknowns whose columns have no leading entry are free: call them $s$ and $t$.`,
      answer: [R`(1) $\left(\begin{array}{cccc|c}1&2&-1&1&1\\0&0&1&1&2\\0&0&0&0&0\end{array}\right)$; both ranks are $2$`, R`(2) $x_1=3-2s-2t$, $x_2=s$, $x_3=2-t$, $x_4=t$, for any numbers $s$ and $t$`],
      sol: R`
**(1)** Row 2 $-\,2\times$ row 1 gives $(0,0,1,1\mid2)$, and row 3 $+$ row 1 gives $(0,0,2,2\mid4)$, twice that. Then row 3 $-\,2\times$ row 2 is zero:
$$\left(\begin{array}{cccc|c}1&2&-1&1&1\\0&0&1&1&2\\0&0&0&0&0\end{array}\right)$$
Two nonzero rows: $\operatorname{rank}A=\operatorname{rank}(A\mid\mathbf b)=2$. That is less than the $4$ unknowns, so the roots are indeterminate, with $4-2=2$ parameters.

**(2)** The leading entries are in columns 1 and 3, so $x_2$ and $x_4$ are free: $x_2=s$, $x_4=t$. Row 2: $x_3=2-t$. Row 1: $x_1=1-2s+x_3-x_4=3-2s-2t$. Check in the third equation:
$$-(3-2s-2t)-2s+3(2-t)+t=3$$` },
    { id: '3.3', src: 'A constant decides', added: DEC14,
      stem: R`For a real constant $a$,
$$\begin{cases}x+y+z=1\\x+2y+az=3\\2x+3y+(a^2-3a+4)z=a+1\end{cases}$$`,
      parts: [R`Reduce the augmented matrix to a row echelon form, keeping $a$, and find $|A|$.`, R`For which $a$ are the roots unique? Find them.`, R`For which $a$ are the roots indeterminate? Find them.`, R`For which $a$ are there no roots? Give $\operatorname{rank}A$ and $\operatorname{rank}(A\mid\mathbf b)$ then.`],
      hint: R`Only the third row operation is needed. Factor the last diagonal entry, and don't divide by it until you know it isn't $0$.`,
      answer: [R`(1) $\left(\begin{array}{ccc|c}1&1&1&1\\0&1&a-1&2\\0&0&(a-1)(a-3)&a-3\end{array}\right)$, $|A|=(a-1)(a-3)$`, R`(2) $a\ne1$ and $a\ne3$: $x=-\frac{1}{a-1}$, $y=1$, $z=\frac{1}{a-1}$`, R`(3) $a=3$: $x=-1+t$, $y=2-2t$, $z=t$`, R`(4) $a=1$: $\operatorname{rank}A=2$, $\operatorname{rank}(A\mid\mathbf b)=3$`],
      sol: R`
**(1)** Row 2 $-$ row 1 and row 3 $-\,2\times$ row 1:
$$\left(\begin{array}{ccc|c}1&1&1&1\\0&1&a-1&2\\0&1&a^2-3a+2&a-1\end{array}\right)$$
Row 3 $-$ row 2 leaves $a^2-3a+2-(a-1)=a^2-4a+3=(a-1)(a-3)$ and $a-1-2=a-3$:
$$\left(\begin{array}{ccc|c}1&1&1&1\\0&1&a-1&2\\0&0&(a-1)(a-3)&a-3\end{array}\right)$$
No swaps or scaling were used, so $|A|=1\cdot1\cdot(a-1)(a-3)$.

**(2)** When $(a-1)(a-3)\ne0$, every column has a pivot: the roots are unique. Row 3: $z=\frac{a-3}{(a-1)(a-3)}=\frac{1}{a-1}$. Row 2: $y=2-(a-1)z=1$. Row 1: $x=1-y-z=-\frac{1}{a-1}$.

**(3)** With $a=3$ the last row is $(0\ 0\ 0\mid0)$, and the rows left are $x+y+z=1$ and $y+2z=2$. So $z=t$ is free, $y=2-2t$ and $x=1-y-z=-1+t$.

**(4)** With $a=1$ the last row is $(0\ 0\ 0\mid-2)$: $0=-2$, so there are no roots. Then $\operatorname{rank}A=2$, but $\operatorname{rank}(A\mid\mathbf b)=3$.` },
    { id: '3.4', src: 'Reading a row echelon form', added: DEC14,
      stem: R`Each matrix is a row echelon form of the augmented matrix of a system in $x$, $y$ and $z$. Give $\operatorname{rank}A$ and $\operatorname{rank}(A\mid\mathbf b)$, and the roots if there are any.`,
      parts: [R`$\left(\begin{array}{ccc|c}1&2&0&3\\0&0&1&-1\\0&0&0&0\end{array}\right)$`, R`$\left(\begin{array}{ccc|c}1&-1&2&0\\0&1&1&2\\0&0&0&5\end{array}\right)$`, R`$\left(\begin{array}{ccc|c}2&1&1&6\\0&3&-1&4\\0&0&4&8\end{array}\right)$`, R`$\left(\begin{array}{ccc|c}1&0&2&1\\0&1&-1&2\\0&0&1&3\\0&0&0&0\end{array}\right)$, from four equations`],
      hint: R`The rank is the number of nonzero rows. Compare it with the number of unknowns, $3$.`,
      answer: [R`(1) Both ranks are $2$: $x=3-2t$, $y=t$, $z=-1$`, R`(2) $\operatorname{rank}A=2$, $\operatorname{rank}(A\mid\mathbf b)=3$: no roots`, R`(3) Both ranks are $3$: $x=1$, $y=2$, $z=2$`, R`(4) Both ranks are $3$: $x=-5$, $y=5$, $z=3$`],
      sol: R`
**(1)** Two nonzero rows, with or without the last column: both ranks are $2<3$, so there is $3-2=1$ parameter. Column 2 has no leading entry: $y=t$. Then $z=-1$ and $x=3-2t$.

**(2)** The last row says $0=5$. Without the last column it is a zero row, so $\operatorname{rank}A=2$, but $\operatorname{rank}(A\mid\mathbf b)=3$: no roots.

**(3)** Three nonzero rows and three unknowns: the roots are unique. $4z=8$ gives $z=2$; $3y-z=4$ gives $y=2$; $2x+y+z=6$ gives $x=1$.

**(4)** The zero row is harmless: both ranks are $3$, the number of unknowns, so the roots are unique. $z=3$, then $y=2+z=5$, then $x=1-2z=-5$.` },
    { id: '3.5', src: "Cramer's rule", added: DEC18,
      stem: R`Solve by Cramer's rule.`,
      parts: [R`$\begin{cases}3x-2y=4\\5x+y=11\end{cases}$`, R`$\begin{cases}x+y+z=6\\2x-y+z=3\\x+2y-z=2\end{cases}$`],
      hint: R`$x_i=\frac{|A_i|}{|A|}$, with column $i$ of $A$ replaced by the constants.`,
      answer: [R`(1) $x=2$, $y=1$`, R`(2) $x=1$, $y=2$, $z=3$`],
      sol: R`
**(1)** $|A|=\begin{vmatrix}3&-2\\5&1\end{vmatrix}=3+10=13$. Put the constants $(4,11)$ in column 1, then in column 2:
$$\begin{gathered}x=\frac{1}{13}\begin{vmatrix}4&-2\\11&1\end{vmatrix}=\frac{26}{13}=2\\y=\frac{1}{13}\begin{vmatrix}3&4\\5&11\end{vmatrix}=\frac{13}{13}=1\end{gathered}$$

**(2)** Expanding along row 1, $|A|=\begin{vmatrix}1&1&1\\2&-1&1\\1&2&-1\end{vmatrix}=-1+3+5=7$. Then
$$\begin{aligned}x&=\frac{1}{7}\begin{vmatrix}6&1&1\\3&-1&1\\2&2&-1\end{vmatrix}=\frac{7}{7}=1\\y&=\frac{1}{7}\begin{vmatrix}1&6&1\\2&3&1\\1&2&-1\end{vmatrix}=\frac{14}{7}=2\\z&=\frac{1}{7}\begin{vmatrix}1&1&6\\2&-1&3\\1&2&2\end{vmatrix}=\frac{21}{7}=3\end{aligned}$$
Check: $1+2+3=6$, $2-2+3=3$ and $1+4-3=2$.` },
    { id: '3.6', src: 'Homogeneous systems', added: DEC18,
      stem: R`A homogeneous system $A\mathbf x=\mathbf 0$ always has the root $\mathbf 0$.`,
      parts: [R`Find every root of $\begin{cases}x-y+2z=0\\2x+y+z=0\\3x+3z=0\end{cases}$ and its degree of freedom.`, R`For which $k$ does $\begin{cases}x+y+z=0\\x+2y+kz=0\\x+4y+k^2z=0\end{cases}$ have roots other than $\mathbf 0$? Find them.`],
      hint: R`Row reduce the coefficient matrix alone: the constants stay $0$. Roots other than $\mathbf 0$ exist exactly when the rank is less than the number of unknowns.`,
      answer: [R`(1) $(x,y,z)=t(-1,1,1)$ for any number $t$; degree of freedom $1$`, R`(2) $k=1$: $t(-1,0,1)$; $k=2$: $t(0,-1,1)$; any other $k$ gives only $\mathbf 0$`],
      sol: R`
**(1)** Row 2 $-\,2\times$ row 1 and row 3 $-\,3\times$ row 1, then row 3 $-$ row 2:
$$\begin{pmatrix}1&-1&2\\0&3&-3\\0&0&0\end{pmatrix}$$
The rank is $2<3$, so $z$ is free: $z=t$, then $y=t$ and $x=y-2z=-t$. The roots are $t(-1,1,1)$, and the degree of freedom is $3-2=1$.

**(2)** The coefficient matrix is the transpose of a Vandermonde matrix (Part 3) with the numbers $1$, $2$ and $k$, so $|A|=(2-1)(k-1)(k-2)$. There are roots other than $\mathbf 0$ exactly when $|A|=0$: $k=1$ or $k=2$.

**(3)** $k=1$: the rows reduce to $(1,1,1)$ and $(0,1,0)$, so $y=0$, $z=t$ and $x=-t$: the roots are $t(-1,0,1)$. $k=2$: they reduce to $(1,1,1)$ and $(0,1,1)$, so $z=t$, $y=-t$ and $x=0$: the roots are $t(0,-1,1)$.` },
  ],
  // Part 8: LDU decomposition (new, 14 Dec)
  u9: [
    { id: '1.23', src: 'Diagonal matrices', added: NOV30,
      stem: R`Let $D=\operatorname{diag}(2,-1,3)$, the $3\times3$ diagonal matrix with $2$, $-1$ and $3$ on its main diagonal, and
$$A=\begin{pmatrix}1&2\\0&1\\-1&4\end{pmatrix}$$`,
      parts: [R`$D^3$`, R`$D^{-1}$`, R`$DA$`],
      hint: R`Powers and the inverse act on each diagonal entry. $DA$ multiplies each row of $A$ by the matching diagonal entry.`,
      answer: [R`(1) $\operatorname{diag}(8,-1,27)$`, R`(2) $\operatorname{diag}(\frac{1}{2},-1,\frac{1}{3})$`, R`(3) $\begin{pmatrix}2&4\\0&-1\\-3&12\end{pmatrix}$`],
      sol: R`
**(1)** Cube each diagonal entry: $2^3=8$, $(-1)^3=-1$ and $3^3=27$, so $D^3=\operatorname{diag}(8,-1,27)$.

**(2)** No diagonal entry is $0$, so $D$ is invertible, and $D^{-1}=\operatorname{diag}(\frac{1}{2},-1,\frac{1}{3})$. Check: $DD^{-1}=\operatorname{diag}(1,1,1)=I$.

**(3)** $DA$ multiplies row $1$ of $A$ by $2$, row $2$ by $-1$ and row $3$ by $3$:
$$DA=\begin{pmatrix}2&4\\0&-1\\-3&12\end{pmatrix}$$
$AD$ isn't defined here: $(3\times2)(3\times3)$.` },
    { id: '1.24', src: 'Triangular matrices', added: NOV30,
      stem: R`Let
$$\begin{gathered}U=\begin{pmatrix}1&2&-1\\0&3&1\\0&0&-2\end{pmatrix}\\[6pt]V=\begin{pmatrix}2&0&1\\0&1&4\\0&0&1\end{pmatrix},\quad W=\begin{pmatrix}1&0&0\\4&0&0\\2&5&3\end{pmatrix}\end{gathered}$$`,
      parts: [R`Calculate $UV$. What kind of matrix is it, and what is on its main diagonal?`, R`Which of $U$, $V$ and $W$ are invertible?`, R`What kind of matrix is $W^T$?`],
      hint: R`A triangular matrix is invertible exactly when its main diagonal has no $0$.`,
      answer: [R`(1) $\mathord{UV=\begin{pmatrix}2&2&8\\0&3&13\\0&0&-2\end{pmatrix}}$, upper triangular, with the products of the diagonal entries on its diagonal: $1\cdot2$, $3\cdot1$ and $(-2)\cdot1$`,
               R`(2) $U$ and $V$, but not $W$: it has a $0$ on its main diagonal.`, R`(3) Upper triangular`],
      sol: R`
**(1)** Row by column. For example, the top-right entry is $1\cdot1+2\cdot4+(-1)\cdot1=8$:
$$UV=\begin{pmatrix}2&2&8\\0&3&13\\0&0&-2\end{pmatrix}$$
It is upper triangular again, and its diagonal holds the products of the diagonal entries: $1\cdot2=2$, $3\cdot1=3$ and $(-2)\cdot1=-2$.

**(2)** The diagonals of $U$ ($1$, $3$, $-2$) and $V$ ($2$, $1$, $1$) have no $0$, so both are invertible. $W$ is lower triangular with a $0$ in the middle of its diagonal, so it is not.

**(3)** The transpose of a lower triangular matrix is upper triangular:
$$W^T=\begin{pmatrix}1&4&2\\0&0&5\\0&0&3\end{pmatrix}$$` },
    { id: '9.1', src: 'An LDU decomposition', added: DEC14,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&-1&3\\4&1&5\\2&-7&9\end{pmatrix}}$.`,
      parts: [R`Reduce $A$ to a row echelon form without row swaps, writing down each multiplier.`, R`Write $A=LDU$, with $L$ and $U$ triangular with $1$s on the diagonal and $D$ diagonal.`, R`Find $|A|$.`],
      hint: R`Use only row $i$ $-\,l_{ij}\times$ row $j$. The multipliers make $L$, the pivots $D$, and the rows divided by their pivots $U$.`,
      answer: [R`(1) $\begin{pmatrix}2&-1&3\\0&3&-1\\0&0&4\end{pmatrix}$, with $l_{21}=2$, $l_{31}=1$, $l_{32}=-2$`, R`(2) $\mathord{L=\begin{pmatrix}1&0&0\\2&1&0\\1&-2&1\end{pmatrix}}$, $\mathord{D=\begin{pmatrix}2&0&0\\0&3&0\\0&0&4\end{pmatrix}}$, $\mathord{U=\begin{pmatrix}1&-\frac{1}{2}&\frac{3}{2}\\0&1&-\frac{1}{3}\\0&0&1\end{pmatrix}}$`, R`(3) $24$`],
      sol: R`
**(1)** Row 2 $-\,2\times$ row 1 ($l_{21}=2$) and row 3 $-$ row 1 ($l_{31}=1$):
$$\begin{pmatrix}2&-1&3\\0&3&-1\\0&-6&6\end{pmatrix}$$
Row 3 $+\,2\times$ row 2, that is row 3 $-(-2)\times$ row 2 ($l_{32}=-2$):
$$\begin{pmatrix}2&-1&3\\0&3&-1\\0&0&4\end{pmatrix}$$

**(2)** The multipliers go below the diagonal of $L$, the pivots $2,3,4$ into $D$, and each row of the row echelon form divided by its pivot into $U$:
$$\begin{gathered}L=\begin{pmatrix}1&0&0\\2&1&0\\1&-2&1\end{pmatrix},\quad D=\begin{pmatrix}2&0&0\\0&3&0\\0&0&4\end{pmatrix}\\U=\begin{pmatrix}1&-\frac{1}{2}&\frac{3}{2}\\0&1&-\frac{1}{3}\\0&0&1\end{pmatrix}\end{gathered}$$
Check: $DU$ is the row echelon form, and $L(DU)$ gives back row 3 of $A$: $(2,-1,3)-2(0,3,-1)+(0,0,4)=(2,-7,9)$.

**(3)** $|A|=|L||D||U|=1\cdot(2\cdot3\cdot4)\cdot1=24$, the product of the pivots.` },
    { id: '9.2', src: 'A symmetric matrix, and its inverse', added: DEC14,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&6&-2\\6&17&-8\\-2&-8&1\end{pmatrix}}$.`,
      parts: [R`Find $A=LDU$, and check that $U=L^T$.`, R`Find $L^{-1}$ and $D^{-1}$.`, R`Find $A^{-1}=U^{-1}D^{-1}L^{-1}$.`],
      hint: R`$A$ is symmetric, so $U=L^T$ and $U^{-1}=(L^{-1})^T$. For a $3\times3$ $L$ with $1$s on the diagonal, $L^{-1}$ has $-l_{21}$, $-l_{32}$ and $l_{21}l_{32}-l_{31}$ below its diagonal.`,
      answer: [R`(1) $\mathord{L=\begin{pmatrix}1&0&0\\3&1&0\\-1&2&1\end{pmatrix}}$, $D=\operatorname{diag}(2,-1,3)$, $U=L^T$`, R`(2) $\mathord{L^{-1}=\begin{pmatrix}1&0&0\\-3&1&0\\7&-2&1\end{pmatrix}}$, $D^{-1}=\operatorname{diag}\big(\frac{1}{2},-1,\frac{1}{3}\big)$`, R`(3) $\mathord{A^{-1}=\frac{1}{6}\begin{pmatrix}47&-10&14\\-10&2&-4\\14&-4&2\end{pmatrix}}$`],
      sol: R`
**(1)** Row 2 $-\,3\times$ row 1 and row 3 $+$ row 1 ($l_{21}=3$, $l_{31}=-1$):
$$\begin{pmatrix}2&6&-2\\0&-1&-2\\0&-2&-1\end{pmatrix}$$
Then row 3 $-\,2\times$ row 2 ($l_{32}=2$):
$$\begin{pmatrix}2&6&-2\\0&-1&-2\\0&0&3\end{pmatrix}$$
The pivots are $2,-1,3$. Dividing the rows by them gives $(1,3,-1)$, $(0,1,2)$ and $(0,0,1)$:
$$\begin{gathered}L=\begin{pmatrix}1&0&0\\3&1&0\\-1&2&1\end{pmatrix}\\D=\begin{pmatrix}2&0&0\\0&-1&0\\0&0&3\end{pmatrix}\\U=\begin{pmatrix}1&3&-1\\0&1&2\\0&0&1\end{pmatrix}=L^T\end{gathered}$$

**(2)** $L^{-1}$ changes the signs below the diagonal and has $l_{21}l_{32}-l_{31}=3\cdot2-(-1)=7$ in the corner. $D^{-1}$ has the reciprocals:
$$\begin{gathered}L^{-1}=\begin{pmatrix}1&0&0\\-3&1&0\\7&-2&1\end{pmatrix}\\D^{-1}=\begin{pmatrix}\frac{1}{2}&0&0\\0&-1&0\\0&0&\frac{1}{3}\end{pmatrix}\end{gathered}$$
Check row 3 of $LL^{-1}$: $(-1-6+7,\ 2-2,\ 1)=(0,0,1)$.

**(3)** First $D^{-1}L^{-1}$, then $\mathord{U^{-1}=(L^{-1})^T=\begin{pmatrix}1&-3&7\\0&1&-2\\0&0&1\end{pmatrix}}$ on the left:
$$\begin{aligned}D^{-1}L^{-1}&=\begin{pmatrix}\frac{1}{2}&0&0\\3&-1&0\\\frac{7}{3}&-\frac{2}{3}&\frac{1}{3}\end{pmatrix}\\A^{-1}&=(L^{-1})^T\,D^{-1}L^{-1}\\&=\frac{1}{6}\begin{pmatrix}47&-10&14\\-10&2&-4\\14&-4&2\end{pmatrix}\end{aligned}$$
Check: row 1 of $A$ times column 1 of $A^{-1}$ is $\frac{1}{6}(94-60-28)=1$.` },
  ],
};
