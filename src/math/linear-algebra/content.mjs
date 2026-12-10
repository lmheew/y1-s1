// Content for the Linear Algebra page (math/linear-algebra/, the Linear Algebra part of CLA1). Units follow the
// schedule slide of the first Linear Algebra class (24 Nov 2026): four blocks of six classes, each with its class
// numbers and dates. Introduction to matrices is Classes 35–40 (24 Nov – 3 Dec), Determinants 41–46 (4–14 Dec) and
// Simultaneous linear equations 47–52 (15–24 Dec). The midterm, the "Christmas exam", is Class 53 (25 Dec). After it
// come Application, 54–59 (4–15 Jan), and a wrap-up for the final, Class 60 (18 Jan).
// One unit per block: its `days` are its class numbers ("Classes 35–40"), and it grows after each class, with its
// `added` moved to that day so it is New again. In-class quizzes come almost every two classes, but irregularly: each
// next date is announced after a quiz. Quiz 11 (27 Nov, Class 37) covers Classes 35 and 36: a block's `quiz` names its
// quiz for the tile and kickers, and `quizDays` gives each quiz's own classes for the Quizzes tab, since a block of six
// classes may have more than one quiz. `starred` marks a block with a quiz announced.
// Class 36 (26 Nov) wasn't attended, so its notes follow the topics a classmate named (products of matrices, when
// they commute, a start on determinants) and what Quiz 11 asks (the transpose, the scalar triple product as a volume);
// match them to the slides if those arrive. Class 37 was a MATLAB session for the numerical-analysis course.
// Class 38 (30 Nov) follows the reading set for it, Anton's Elementary Linear Algebra 1.4 (inverses, the rules of
// matrix algebra) and 1.7 (diagonal, triangular and symmetric matrices), as its slides weren't seen. Class 39 (1 Dec),
// linear transformations, was written the day before the class from its reading, 1.8. Match both to the slides.
// Class 40 (3 Dec) and the Determinants block so far (Classes 41–43, 4, 7 and 8 Dec) were written on 10 Dec from what
// Quizzes 13 and 14 ask (the Cayley–Hamilton theorem; |A| by expansion, triangles and row operations, |AB| = |A||B|)
// and the textbook's chapter on determinants (Anton 2.1–2.3), as their slides weren't seen. Match them to the slides.
// A block still to come has `upcoming: true` and shows as a greyed-out Summary tile.
// Markup: $inline$, $$display$$, **bold**, "- " list items (continuation lines join the item),
// blank line = new block. Every answer here is checked in verify.py (this folder).
const R = String.raw;
const NOV24 = '2026-11-24';
const NOV29 = '2026-11-29';
const NOV30 = '2026-11-30';
const DEC10 = '2026-12-10';

export const units = [
  {
    id: 'u1', quiz: 'Quizzes 11 & 12', quizDays: { '11': 'Classes 35 & 36', '12': 'Classes 37–39' }, starred: true, days: 'Classes 35–40', dates: '24 Nov – 3 Dec', added: DEC10,
    title: 'Introduction to matrices',
    intro: R`Six classes, 24 Nov to 3 Dec. Notes so far: Classes 35 and 36 (24 and 26 Nov), on sums, differences and scalar multiples, the transpose, products of matrices and a first look at determinants. Class 37 (27 Nov) was a MATLAB session for Introduction to Numerical Analysis Programming, with Quiz 11 on Classes 35 and 36. Class 38 (30 Nov) follows the sections set for it in the textbook (Anton, Elementary Linear Algebra, 1.4 and 1.7): inverses and the rules of matrix algebra, then diagonal, triangular and symmetric matrices. Class 39 (1 Dec), linear transformations, was written ahead of the class from its section, 1.8. Class 40 (3 Dec), with Quiz 12 on Classes 37–39, ended the block with the Cayley–Hamilton theorem for $2\times2$ matrices, which Quiz 13 asks; its slides weren't seen either.`,
    ideas: R`
- **A matrix** is a rectangular array of numbers. An $m\times n$ matrix has $m$ rows and $n$ columns, and $a_{ij}$ is its entry in row $i$ and column $j$ (row first). We write $A=(a_{ij})$:
$$A=\begin{pmatrix}a_{11}&a_{12}&a_{13}\\a_{21}&a_{22}&a_{23}\end{pmatrix}\quad(2\times3)$$
- **Sum and difference:** only for two matrices of the same size, entry by entry. The result has that size too.
$$(A\pm B)_{ij}=a_{ij}\pm b_{ij}$$
- **Scalar multiple:** a number $r$ times $A$ multiplies every entry by $r$.
$$(rA)_{ij}=r\,a_{ij}$$
With $r=-1$ this is $-A$, and $A-B=A+(-1)B$.
- **The class example, $2A-3B$:** double every entry of $A$, triple every entry of $B$, then subtract position by position. With
$$A=\begin{pmatrix}1&2&3\\-2&1&0\end{pmatrix},\quad B=\begin{pmatrix}-1&3&0\\1&-4&2\end{pmatrix}$$
the working is
$$\begin{aligned}2A-3B&=\begin{pmatrix}2+3&4-9&6-0\\-4-3&2+12&0-6\end{pmatrix}\\[4pt]&=\begin{pmatrix}5&-5&6\\-7&14&-6\end{pmatrix}\end{aligned}$$
- **The laws:** for matrices $A$, $B$, $C$ of one size and numbers $r$, $s$:
$$\begin{aligned}A+B&=B+A\\(A+B)+C&=A+(B+C)\\r(A+B)&=rA+rB\\(r+s)A&=rA+sA\end{aligned}$$
These are the commutative law, the associative law and the two distributive laws. So sums and scalar multiples follow the rules of ordinary numbers, and an equation such as $2X-A=B$ is solved for the matrix $X$ as if it held numbers: $\mathord{X=\frac{1}{2}(A+B)}$.
- **Equality:** $A=B$ exactly when $A$ and $B$ have the same size and $a_{ij}=b_{ij}$ for every $i$ and $j$. So an equation between two $m\times n$ matrices is $mn$ equations, one per entry.
- **The transpose** $A^T$: the rows of $A$ become its columns, so $(A^T)_{ij}=a_{ji}$ and an $m\times n$ matrix turns into an $n\times m$ one. Transposing twice gives $A$ back.
$$A=\begin{pmatrix}1&2&3\\4&5&6\end{pmatrix},\quad A^T=\begin{pmatrix}1&4\\2&5\\3&6\end{pmatrix}$$
- **The product $AB$:** defined only when the number of columns of $A$ equals the number of rows of $B$. An $m\times n$ matrix times an $n\times p$ matrix is $m\times p$, and its $(i,j)$ entry is row $i$ of $A$ times column $j$ of $B$, multiplied pair by pair and added:
$$(AB)_{ij}=\sum_{k=1}^{n}a_{ik}b_{kj}$$
- **An example:** the top-left entry here is $1\cdot5+2\cdot7=19$.
$$\begin{pmatrix}1&2\\3&4\end{pmatrix}\begin{pmatrix}5&6\\7&8\end{pmatrix}=\begin{pmatrix}19&22\\43&50\end{pmatrix}$$
The other way round gives a different matrix:
$$\begin{pmatrix}5&6\\7&8\end{pmatrix}\begin{pmatrix}1&2\\3&4\end{pmatrix}=\begin{pmatrix}23&34\\31&46\end{pmatrix}$$
- **Order matters:** in general $AB\ne BA$, and one of them may not even be defined; a $2\times3$ matrix times a $3\times2$ one is $2\times2$, but the other way round it is $3\times3$. When $AB=BA$, $A$ and $B$ **commute**. The identity matrix $I$ ($1$ on the diagonal, $0$ elsewhere) commutes with every square matrix of its size: $AI=IA=A$.
- **Powers:** $A^2=AA$ is defined only for a square matrix.
- **The rules that still hold:**
$$\begin{aligned}(AB)C&=A(BC)\\A(B+C)&=AB+AC\\(A+B)C&=AC+BC\\r(AB)&=(rA)B=A(rB)\end{aligned}$$
But a product keeps its order, so
$$(A+B)^2=A^2+AB+BA+B^2$$
which is $A^2+2AB+B^2$ only when $AB=BA$.
- **A first look at determinants:** a $2\times2$ matrix has the determinant
$$\begin{vmatrix}a&b\\c&d\end{vmatrix}=ad-bc$$
For three vectors in space, the scalar triple product $\mathbf a\cdot(\mathbf b\times\mathbf c)$ is the $3\times3$ determinant with rows $\mathbf a$, $\mathbf b$ and $\mathbf c$:
$$\begin{aligned}\mathbf a\cdot(\mathbf b\times\mathbf c)&=a_1(b_2c_3-b_3c_2)\\&\quad-a_2(b_1c_3-b_3c_1)\\&\quad+a_3(b_1c_2-b_2c_1)\end{aligned}$$
Its absolute value is the volume of the parallelepiped with the edges $\mathbf a$, $\mathbf b$ and $\mathbf c$, and it is $0$ exactly when the three vectors lie in one plane.
$$V=|\mathbf a\cdot(\mathbf b\times\mathbf c)|$$
- **The zero matrix** $O$ has every entry $0$. For matrices of fitting sizes,
$$A+O=A,\quad A-A=O,\quad AO=O$$
But a product can be $O$ when neither factor is, and $AB=AC$ does not give $B=C$: matrices have **no cancellation law**. For example,
$$\begin{pmatrix}1&1\\2&2\end{pmatrix}\begin{pmatrix}1&-1\\-1&1\end{pmatrix}=\begin{pmatrix}0&0\\0&0\end{pmatrix}$$
- **The inverse:** a square matrix $A$ is **invertible** (nonsingular) when some matrix $B$ of its size has $AB=BA=I$. There is only one such $B$, written $A^{-1}$:
$$AA^{-1}=A^{-1}A=I$$
A square matrix with no inverse is **singular**: $O$, for example, or any matrix with a row or a column of zeros.
- **The $2\times2$ inverse:** $\mathord{A=\begin{pmatrix}a&b\\c&d\end{pmatrix}}$ is invertible exactly when its determinant $ad-bc$ is not $0$, and then
$$A^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}$$
Swap the two entries on the main diagonal, change the signs of the other two, and divide by $ad-bc$. For example, $4\cdot2-3\cdot2=2$, so
$$\begin{aligned}\begin{pmatrix}4&3\\2&2\end{pmatrix}^{-1}&=\frac{1}{2}\begin{pmatrix}2&-3\\-2&4\end{pmatrix}\\[4pt]&=\begin{pmatrix}1&-\frac{3}{2}\\-1&2\end{pmatrix}\end{aligned}$$
- **Solving with the inverse:** if $A$ is invertible, $A\mathbf x=\mathbf b$ has exactly one solution, $\mathbf x=A^{-1}\mathbf b$: multiply both sides by $A^{-1}$ on the left. In the same way $AX=B$ gives $X=A^{-1}B$, but $XA=B$ gives $X=BA^{-1}$. There is no dividing by a matrix, and the side matters.
- **Rules for inverses:** for invertible matrices $A$ and $B$ of one size and a number $k\ne0$,
$$\begin{aligned}(AB)^{-1}&=B^{-1}A^{-1}\\(A^{-1})^{-1}&=A\\(kA)^{-1}&=\frac{1}{k}A^{-1}\end{aligned}$$
The order reverses. Multiplying shows why:
$$\begin{aligned}(AB)(B^{-1}A^{-1})&=A(BB^{-1})A^{-1}\\&=AA^{-1}=I\end{aligned}$$
- **Powers:** $A^0=I$, and for an invertible $A$, $A^{-n}=(A^{-1})^n$, the inverse of $A^n$. For integers $r,s\ge0$ (any integers when $A$ is invertible),
$$A^rA^s=A^{r+s},\qquad (A^r)^s=A^{rs}$$
- **Matrix polynomials:** for $p(x)=a_0+a_1x+\dots+a_mx^m$ and a square $A$,
$$p(A)=a_0I+a_1A+\dots+a_mA^m$$
The constant term becomes $a_0I$: $p(x)=x^2-2x+3$ gives $p(A)=A^2-2A+3I$.
- **Rules for the transpose:**
$$\begin{aligned}(A^T)^T&=A\\(A\pm B)^T&=A^T\pm B^T\\(kA)^T&=kA^T\\(AB)^T&=B^TA^T\end{aligned}$$
The order reverses again. If $A$ is invertible, so is $A^T$, and $(A^T)^{-1}=(A^{-1})^T$.
- **Diagonal matrices:** a square matrix whose entries off the main diagonal are all $0$. For $D=\operatorname{diag}(d_1,\dots,d_n)$, with $d_1$, …, $d_n$ on its diagonal,
$$D^k=\operatorname{diag}(d_1^k,\dots,d_n^k)$$
$D$ is invertible exactly when no $d_i$ is $0$, and then $D^{-1}=\operatorname{diag}(\frac{1}{d_1},\dots,\frac{1}{d_n})$. On the left, $D$ multiplies row $i$ by $d_i$; on the right, column $i$:
$$\begin{aligned}\begin{pmatrix}2&0\\0&3\end{pmatrix}\begin{pmatrix}1&4\\5&6\end{pmatrix}&=\begin{pmatrix}2&8\\15&18\end{pmatrix}\\[4pt]\begin{pmatrix}1&4\\5&6\end{pmatrix}\begin{pmatrix}2&0\\0&3\end{pmatrix}&=\begin{pmatrix}2&12\\10&18\end{pmatrix}\end{aligned}$$
- **Triangular matrices:** a square matrix is **upper triangular** when every entry below the main diagonal is $0$ ($a_{ij}=0$ for $i>j$), and **lower triangular** when every entry above it is $0$ ($a_{ij}=0$ for $i<j$). The transpose of an upper triangular matrix is lower triangular, and the other way round. A product of upper triangular matrices is upper triangular, with the products of the diagonal entries on its diagonal (the same for lower). A triangular matrix is invertible exactly when no entry on its main diagonal is $0$, and then its inverse is triangular of the same kind.
- **Symmetric matrices:** a square matrix with $A^T=A$, that is $a_{ij}=a_{ji}$: the entries mirror each other across the main diagonal.
$$\begin{pmatrix}1&4&-2\\4&0&5\\-2&5&3\end{pmatrix}$$
If $A$ and $B$ are symmetric, so are $A^T$, $A\pm B$ and $kA$, but $AB$ is symmetric only when $AB=BA$. An invertible symmetric matrix has a symmetric inverse. And for **any** matrix $A$, $AA^T$ and $A^TA$ are square and symmetric:
$$(AA^T)^T=(A^T)^TA^T=AA^T$$
- **Transformations:** a transformation $T:\mathbb{R}^n\to\mathbb{R}^m$ gives each vector $\mathbf x$ of $\mathbb{R}^n$ (the **domain**) one vector $T(\mathbf x)$ of $\mathbb{R}^m$ (the **codomain**), the **image** of $\mathbf x$. When $m=n$, $T$ is an **operator** on $\mathbb{R}^n$.
- **Matrix transformations:** an $m\times n$ matrix $A$ gives $T_A:\mathbb{R}^n\to\mathbb{R}^m$, $T_A(\mathbf x)=A\mathbf x$, with $\mathbf x$ written as a column. The $n$ columns of $A$ say how many numbers go in, and its $m$ rows how many come out. For example,
$$\begin{pmatrix}1&2&0\\-1&0&3\end{pmatrix}\begin{pmatrix}x_1\\x_2\\x_3\end{pmatrix}=\begin{pmatrix}x_1+2x_2\\-x_1+3x_3\end{pmatrix}$$
is a transformation from $\mathbb{R}^3$ to $\mathbb{R}^2$ that sends $(1,1,1)$ to $(3,2)$.
- **Linear transformations:** $T$ is **linear** when, for all vectors $\mathbf u$, $\mathbf v$ and numbers $k$,
$$\begin{aligned}T(\mathbf u+\mathbf v)&=T(\mathbf u)+T(\mathbf v)\\T(k\mathbf u)&=kT(\mathbf u)\end{aligned}$$
Every matrix transformation is linear, since $A(\mathbf u+\mathbf v)=A\mathbf u+A\mathbf v$ and $A(k\mathbf u)=kA\mathbf u$. A linear $T$ has $T(\mathbf 0)=\mathbf 0$ and keeps every combination, $T(k_1\mathbf v_1+k_2\mathbf v_2)=k_1T(\mathbf v_1)+k_2T(\mathbf v_2)$, so it is known once it is known on a few vectors. A shift such as $T(x,y)=(x+1,y)$ is not linear ($T(\mathbf 0)\ne\mathbf 0$), and neither is a formula with $x^2$ or $xy$ in it.
- **The standard matrix:** the other way round, every linear $T:\mathbb{R}^n\to\mathbb{R}^m$ is a matrix transformation, $T(\mathbf x)=[T]\mathbf x$, for exactly one matrix $[T]$. Its columns are the images of the standard unit vectors $\mathbf e_1=(1,0,\dots,0)$, …, $\mathbf e_n=(0,\dots,0,1)$:
$$[T]=\big(\,T(\mathbf e_1)\mid T(\mathbf e_2)\mid\cdots\mid T(\mathbf e_n)\,\big)$$
For example, $T(x_1,x_2)=(2x_1-x_2,\ x_1+3x_2,\ 4x_2)$ has $T(\mathbf e_1)=(2,1,0)$ and $T(\mathbf e_2)=(-1,3,4)$, so
$$[T]=\begin{pmatrix}2&-1\\1&3\\0&4\end{pmatrix}$$
Each row holds the coefficients of one line of the formula.
- **Reflections** of the plane about the $x$-axis, $(x,y)\mapsto(x,-y)$, about the $y$-axis, $(x,y)\mapsto(-x,y)$, and about the line $y=x$, $(x,y)\mapsto(y,x)$, have the standard matrices
$$\begin{pmatrix}1&0\\0&-1\end{pmatrix},\quad\begin{pmatrix}-1&0\\0&1\end{pmatrix},\quad\begin{pmatrix}0&1\\1&0\end{pmatrix}$$
- **Projections** (orthogonal) onto the $x$-axis, $(x,y)\mapsto(x,0)$, and onto the $y$-axis, $(x,y)\mapsto(0,y)$:
$$\begin{pmatrix}1&0\\0&0\end{pmatrix},\quad\begin{pmatrix}0&0\\0&1\end{pmatrix}$$
- **Rotation** about the origin through an angle $\theta$, anticlockwise: $\mathbf e_1$ goes to $(\cos\theta,\sin\theta)$ and $\mathbf e_2$ to $(-\sin\theta,\cos\theta)$, so
$$R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}$$
A quarter turn, $\theta=\frac{\pi}{2}$, sends $(x,y)$ to $(-y,x)$.
- **Scaling** by a number $k\ge0$, $\mathbf x\mapsto k\mathbf x$, has the standard matrix $kI$: a dilation when $k>1$, a contraction when $0\le k<1$.
- **The Cayley–Hamilton theorem** (Class 40): every $\mathord{A=\begin{pmatrix}a&b\\c&d\end{pmatrix}}$ satisfies
$$A^2-(a+d)A+(ad-bc)I=O$$
$a+d$ is the sum of the diagonal (the trace) and $ad-bc=|A|$. For $\mathord{A=\begin{pmatrix}4&1\\2&3\end{pmatrix}}$ it reads $A^2-7A+10I=O$.
- **Using it:** it turns $A^2$ into $(a+d)A-(ad-bc)I$, so any power of $A$, and any polynomial $p(A)$, comes down to $rA+sI$. Divide $p(x)$ by $x^2-(a+d)x+(ad-bc)$; the bracket becomes $O$ at $A$, and only the remainder is left:
$$\begin{aligned}p(x)&=q(x)\big(x^2-(a+d)x+(ad-bc)\big)+r(x)\\p(A)&=r(A)\end{aligned}$$
When $ad-bc\ne0$ it also gives the inverse: $A\big((a+d)I-A\big)=(ad-bc)I$, so $A^{-1}=\frac{1}{ad-bc}\big((a+d)I-A\big)$, the $2\times2$ formula again.`,
    watch: R`
- Matrices of different sizes can't be added, subtracted or equal: $A+B$ for a $2\times3$ and a $3\times2$ matrix is not defined. Don't fill the gaps with zeros.
- $a_{ij}$ is row $i$, column $j$: $a_{23}$ is in the second row and the third column, not the other way round.
- $rA$ multiplies every entry of $A$ by $r$, not just one row or one column.
- In $2A-3B$ the minus goes to every entry of $3B$: a negative $b_{ij}$ turns into a plus, as in $2\cdot1-3\cdot(-1)=2+3$.
- An equation between matrices needs every entry to match. If one pair can't match (say $2$ on one side and $4$ on the other), there is no solution.
- The transpose of an $m\times n$ matrix is $n\times m$: write each row as a column, in order.
- Check the sizes before you multiply: in $(m\times n)(n\times p)$ the inner numbers must match, and the outer ones give the size of the result.
- $(AB)_{ij}$ is a row times a column, not $a_{ij}b_{ij}$: matrices are not multiplied entry by entry.
- Keep the order: $AB$ and $BA$ are different matrices (or one isn't defined), so $(A+B)^2\ne A^2+2AB+B^2$ in general.
- $A^2$ needs a square matrix: a $1\times3$ row times itself is not defined.
- A volume is $|\mathbf a\cdot(\mathbf b\times\mathbf c)|$: a negative triple product only means the other orientation.
- $AB=O$ doesn't mean $A=O$ or $B=O$, and $AB=AC$ doesn't give $B=C$ unless $A$ is invertible.
- In the $2\times2$ inverse, swap $a$ and $d$ but only change the signs of $b$ and $c$, then divide by $ad-bc$. If $ad-bc=0$, there is no inverse.
- $(AB)^{-1}=B^{-1}A^{-1}$ and $(AB)^T=B^TA^T$: the order reverses, and $A^{-1}B^{-1}$ is usually a different matrix.
- There is no $\frac{B}{A}$ for matrices: $AX=B$ gives $X=A^{-1}B$, and $XA=B$ gives $X=BA^{-1}$.
- In $p(A)$ the constant term is a multiple of $I$: $A^2-2A+3$ means $A^2-2A+3I$.
- $DA$ multiplies the rows of $A$ by the diagonal entries of $D$, and $AD$ its columns.
- A diagonal or triangular matrix with a $0$ on its main diagonal has no inverse.
- Two symmetric matrices have a symmetric product only when they commute.
- An $m\times n$ matrix maps $\mathbb{R}^n$ to $\mathbb{R}^m$: its number of columns is the size of the input.
- To test whether $T$ is linear, try $T(\mathbf 0)$ first: if it isn't $\mathbf 0$, $T$ isn't linear. If it is, check both conditions: a square or a product of the variables breaks them.
- $T(\mathbf e_1)$, $T(\mathbf e_2)$, … go into the standard matrix as columns, not rows.
- In the rotation matrix the minus sign is at the top right, $-\sin\theta$, for an anticlockwise turn.
- In the Cayley–Hamilton equation the last term is $+(ad-bc)I$ with the sign of $ad-bc$ inside: when $ad-bc=-4$ the equation is $A^2-(a+d)A-4I=O$. And the constant is a multiple of $I$, never a bare number.
- To find $p(A)$ with the theorem, divide $p(x)$ and keep the remainder: don't drop terms of $p$ or put numbers in for $A$.`,
  },
  {
    id: 'u2', quiz: 'Quizzes 13 & 14', quizDays: { '13': 'Classes 40 & 41', '14': 'Classes 42 & 43' }, starred: true, days: 'Classes 41–46', dates: '4–14 Dec', added: DEC10,
    title: 'Determinants',
    intro: R`Six classes, 4 to 14 Dec. Notes so far: Classes 41–43 (4, 7 and 8 Dec). Their slides weren't seen, so these notes follow what Quizzes 13 and 14 ask and the textbook's chapter on determinants (Anton, Elementary Linear Algebra, 2.1–2.3): cofactor expansion, triangular matrices, row operations, and the rules for products, transposes and inverses. Quiz 13 (7 Dec, Class 42) covers Classes 40 and 41, and Quiz 14 (10 Dec, Class 44) Classes 42 and 43. The rest follow after each class.`,
    ideas: R`
- **The determinant** of a square matrix $A$, written $|A|$ or $\det A$, is one number. For a $2\times2$ matrix it is $ad-bc$. For a $3\times3$ matrix, expand along row 1 with the signs $+,-,+$, each entry times the $2\times2$ determinant left when its row and column are crossed out:
$$\begin{aligned}|A|&=a_{11}\begin{vmatrix}a_{22}&a_{23}\\a_{32}&a_{33}\end{vmatrix}-a_{12}\begin{vmatrix}a_{21}&a_{23}\\a_{31}&a_{33}\end{vmatrix}\\&\quad+a_{13}\begin{vmatrix}a_{21}&a_{22}\\a_{31}&a_{32}\end{vmatrix}\end{aligned}$$
- **Minors and cofactors:** the minor $M_{ij}$ is the determinant left when row $i$ and column $j$ are deleted, and the cofactor is $C_{ij}=(-1)^{i+j}M_{ij}$. The signs $(-1)^{i+j}$ make a checkerboard that starts with $+$ in the top left corner:
$$\begin{pmatrix}+&-&+&\cdots\\-&+&-&\cdots\\+&-&+&\cdots\\\vdots&\vdots&\vdots&\ddots\end{pmatrix}$$
- **Cofactor expansion:** $|A|$ is the sum of the entries of any one row, or any one column, each times its cofactor:
$$|A|=\sum_{j=1}^{n}a_{ij}C_{ij}=\sum_{i=1}^{n}a_{ij}C_{ij}$$
Every row and every column gives the same number, so pick the one with the most zeros. If it has only one entry that isn't $0$, the determinant is that entry times its cofactor, and the size drops by one; repeat until the matrix is small.
- **Triangular matrices:** when every entry below the main diagonal is $0$ (upper triangular), or every entry above it (lower triangular), the determinant is the product of the diagonal entries. So $|I|=1$, and $\begin{vmatrix}3&1&5\\0&-2&4\\0&0&1\end{vmatrix}=3\cdot(-2)\cdot1=-6$.
- **Row operations:** swapping two rows changes the sign of the determinant; multiplying one row by $k$ multiplies the determinant by $k$ (so a common factor of a row can be taken out in front); adding a multiple of one row to another doesn't change it. The same holds for columns. To evaluate a big determinant, clear a column under a $1$ with the third operation (no change), then expand along that column, or reduce all the way to a triangle, counting the swaps and the factors.
- **When it is $0$:** a row or column of zeros, two equal rows (or columns), or one row a multiple of another give $|A|=0$: one row operation makes a row of zeros. This works for complex entries too: if row 3 is $i$ times row 1, then row 3 $-\,i\times$ row 1 is zero. Look for this before expanding a big determinant.
- **Products, transposes and inverses:** for $n\times n$ matrices $A$ and $B$,
$$\begin{gathered}|AB|=|A||B|,\qquad|A^T|=|A|\\|kA|=k^n|A|,\qquad|A^{-1}|=\frac{1}{|A|}\end{gathered}$$
So $|B|=\frac{|AB|}{|A|}$ can be found from $|AB|$ when $AB$ is easier to evaluate, for example triangular.
- **Invertible matrices:** $A$ has an inverse exactly when $|A|\ne0$. A matrix with $|A|=0$ is singular: the $2\times2$ formula would divide by $ad-bc=0$.`,
    watch: R`
- Each cofactor carries the sign of its place, $(-1)^{i+j}$, whatever the sign of the entry: along row 2 of a $3\times3$ the signs are $-,+,-$.
- A row swap changes the sign: count the swaps you make while reducing.
- Multiplying a row by $k$ to avoid fractions multiplies the determinant by $k$: divide it back out at the end.
- $|kA|=k^n|A|$, not $k|A|$: every one of the $n$ rows is multiplied by $k$.
- $|A+B|$ is not $|A|+|B|$ in general; only products split: $|AB|=|A||B|$.
- Zeros above the other diagonal (from the top right to the bottom left) don't make a triangular matrix: expand instead of multiplying the main diagonal.
- The rule of Sarrus (the six diagonal products) works only for $3\times3$ determinants: a $4\times4$ needs expansion or row operations.`,
  },
  { id: 'u3', upcoming: true, days: 'Classes 47–52', dates: '15–24 Dec', title: 'Simultaneous linear equations' },
  { id: 'u4', upcoming: true, days: 'Classes 54–59', dates: '4–15 Jan', title: 'Application' },
];

export const habits = R`
- Write each matrix's size ($m\times n$) next to it before you add, subtract or compare: matrices of different sizes can't be added and are never equal.
- Work one position at a time, and write every sign: $2a_{ij}-3b_{ij}$ with $b_{ij}<0$ becomes a sum.
- For a matrix equation such as $2X-A=B$, solve for $X$ first, $\mathord{X=\frac{1}{2}(A+B)}$, then work out the entries.
- Before multiplying, write the sizes $(m\times n)(n\times p)$ under the product: the inner numbers must match.
- For "all products of two matrices", check every pair in both orders, squares included, before calculating anything.
- Keep entries exact: fractions such as $\frac{3}{2}$, not decimals.
- After finding an inverse, multiply it back: $AA^{-1}$ must come out as $I$.
- For a standard matrix, work out $T(\mathbf e_1)$, $T(\mathbf e_2)$, … first, then write them side by side as columns.
- Before expanding a determinant, look for a triangle, a row or column with one entry that isn't $0$, and rows or columns that are multiples of each other.
- Write the sign of each cofactor before its minor, and the operations you use next to the rows (row 2 $+\,2\times$ row 1).`;

// ---------------- Practice ----------------
// ids are unit number.n (1.1, 1.2 …), kept in this page's own store: append new problems and never renumber.
export const practice = {
  u1: [
    { src: 'Size and entries', added: NOV24,
      stem: R`Let
$$A=\begin{pmatrix}4&-1&0&7\\2&5&-3&1\\-6&8&9&-2\end{pmatrix}$$`,
      parts: [R`What is the size of $A$?`, R`Find $a_{23}$ and $a_{32}$.`, R`Find $a_{14}+a_{41}$, or say why it doesn't exist.`],
      hint: R`Rows come first: $a_{ij}$ is in row $i$ and column $j$.`,
      answer: [R`(1) $3\times4$`, R`(2) $a_{23}=-3$, $a_{32}=8$`, R`(3) It doesn't exist: $A$ has no row $4$.`],
      sol: R`
**(1)** $A$ has $3$ rows and $4$ columns, so it is a $3\times4$ matrix.

**(2)** $a_{23}$ is in row $2$, column $3$: $a_{23}=-3$. $a_{32}$ is in row $3$, column $2$: $a_{32}=8$. Swapping the two indices gives a different entry.

**(3)** $a_{14}=7$ is in row $1$, column $4$, but $a_{41}$ would be in row $4$, and $A$ has only $3$ rows. So $a_{14}+a_{41}$ doesn't exist.` },
    { src: 'Sum and difference', added: NOV24,
      stem: R`Work out each matrix, where
$$A=\begin{pmatrix}2&-1&4\\0&3&-5\end{pmatrix},\quad B=\begin{pmatrix}-3&2&1\\6&-4&2\end{pmatrix}$$`,
      parts: [R`$A+B$`, R`$A-B$`],
      hint: R`Both are $2\times3$, so both are defined. Work position by position, and watch the signs in $A-B$.`,
      answer: [R`(1) $\begin{pmatrix}-1&1&5\\6&-1&-3\end{pmatrix}$`, R`(2) $\begin{pmatrix}5&-3&3\\-6&7&-7\end{pmatrix}$`],
      sol: R`
$A$ and $B$ are both $2\times3$, so both are defined, and each result is $2\times3$ too.

**(1)** Add matching entries:
$$\begin{aligned}A+B&=\begin{pmatrix}2-3&-1+2&4+1\\0+6&3-4&-5+2\end{pmatrix}\\[4pt]&=\begin{pmatrix}-1&1&5\\6&-1&-3\end{pmatrix}\end{aligned}$$

**(2)** Subtract matching entries. A negative entry of $B$ turns into a plus:
$$\begin{aligned}A-B&=\begin{pmatrix}2+3&-1-2&4-1\\0-6&3+4&-5-2\end{pmatrix}\\[4pt]&=\begin{pmatrix}5&-3&3\\-6&7&-7\end{pmatrix}\end{aligned}$$` },
    { src: 'Like the class example', added: NOV24,
      stem: R`Work out each matrix, where
$$A=\begin{pmatrix}1&0&-2\\3&-1&4\end{pmatrix},\quad B=\begin{pmatrix}2&-3&1\\-1&0&5\end{pmatrix}$$`,
      parts: [R`$3A-2B$`, R`$2(A-B)+B$. Simplify it with the laws first.`],
      hint: R`(1) Work out $3A$ and $2B$ first. (2) The distributive law turns $2(A-B)+B$ into $2A-B$.`,
      answer: [R`(1) $\begin{pmatrix}-1&6&-8\\11&-3&2\end{pmatrix}$`, R`(2) $\begin{pmatrix}0&3&-5\\7&-2&3\end{pmatrix}$`],
      sol: R`
**(1)** Multiply first:
$$3A=\begin{pmatrix}3&0&-6\\9&-3&12\end{pmatrix},\quad 2B=\begin{pmatrix}4&-6&2\\-2&0&10\end{pmatrix}$$
Then subtract position by position:
$$\begin{aligned}3A-2B&=\begin{pmatrix}3-4&0+6&-6-2\\9+2&-3-0&12-10\end{pmatrix}\\[4pt]&=\begin{pmatrix}-1&6&-8\\11&-3&2\end{pmatrix}\end{aligned}$$

**(2)** By the distributive law, $2(A-B)+B=2A-2B+B=2A-B$. So
$$\begin{aligned}2A-B&=\begin{pmatrix}2-2&0+3&-4-1\\6+1&-2-0&8-5\end{pmatrix}\\[4pt]&=\begin{pmatrix}0&3&-5\\7&-2&3\end{pmatrix}\end{aligned}$$
Working out $2(A-B)$ first and then adding $B$ gives the same matrix, in more steps.` },
    { src: 'Which ones are defined?', added: NOV24,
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
    { src: 'Equal matrices', added: NOV24,
      stem: R`Find the unknowns, or show that there are none.`,
      parts: [R`$\mathord{\begin{pmatrix}x+y&3\\2z&x-y\end{pmatrix}=\begin{pmatrix}7&3\\-4&1\end{pmatrix}}$`, R`$\mathord{\begin{pmatrix}a+1&2\\0&a\end{pmatrix}=\begin{pmatrix}3&2\\0&1\end{pmatrix}}$`],
      hint: R`Equal matrices have equal entries: write one equation for each position.`,
      answer: [R`(1) $x=4$, $y=3$, $z=-2$`, R`(2) No solution`],
      sol: R`
Both sides are $2\times2$ each time, so each matrix equation means four equations, one per entry.

**(1)** The entries give $x+y=7$, $3=3$, $2z=-4$ and $x-y=1$. Adding the first and the last: $2x=8$, so $x=4$ and $y=3$. From $2z=-4$, $z=-2$.

**(2)** The top-left entries give $a+1=3$, so $a=2$. The bottom-right entries give $a=1$. Both can't hold, so there is no solution: the two matrices are never equal.` },
    { src: 'Solve for a matrix', added: NOV24,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&-4\\6&0\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}2&1\\0&-3\end{pmatrix}}$. Find the matrix $X$ with $3X+A=2B$.`,
      parts: [],
      hint: R`Solve for $X$ as with numbers first: $X=\frac{1}{3}(2B-A)$.`,
      answer: [R`$\mathord{X=\begin{pmatrix}1&2\\-2&-2\end{pmatrix}}$`],
      sol: R`
**(1)** Move $A$ to the other side and divide by $3$, as with numbers (the laws allow it):
$$3X=2B-A,\qquad X=\frac{1}{3}(2B-A)$$

**(2)** Work out $2B-A$:
$$\begin{aligned}2B-A&=\begin{pmatrix}4-1&2+4\\0-6&-6-0\end{pmatrix}\\[4pt]&=\begin{pmatrix}3&6\\-6&-6\end{pmatrix}\end{aligned}$$

**(3)** Divide every entry by $3$:
$$X=\begin{pmatrix}1&2\\-2&-2\end{pmatrix}$$
Check:
$$\begin{aligned}3X+A&=\begin{pmatrix}3+1&6-4\\-6+6&-6+0\end{pmatrix}\\[4pt]&=\begin{pmatrix}4&2\\0&-6\end{pmatrix}=2B\end{aligned}$$` },
    { src: 'Two unknown matrices', added: NOV24,
      stem: R`Find the matrices $X$ and $Y$ with $X+Y=A$ and $X-Y=B$, where $\mathord{A=\begin{pmatrix}4&2\\-2&6\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}2&-4\\0&2\end{pmatrix}}$.`,
      parts: [],
      hint: R`Add the two equations to get $2X$, and subtract them to get $2Y$, as with two numbers.`,
      answer: [R`$\mathord{X=\begin{pmatrix}3&-1\\-1&4\end{pmatrix}}$, $\mathord{Y=\begin{pmatrix}1&3\\-1&2\end{pmatrix}}$`],
      sol: R`
**(1)** Adding the equations gives $2X=A+B$, and subtracting them gives $2Y=A-B$. So
$$X=\frac{1}{2}(A+B),\qquad Y=\frac{1}{2}(A-B)$$

**(2)** Work them out:
$$\begin{aligned}X&=\frac{1}{2}\begin{pmatrix}6&-2\\-2&8\end{pmatrix}=\begin{pmatrix}3&-1\\-1&4\end{pmatrix}\\[4pt]Y&=\frac{1}{2}\begin{pmatrix}2&6\\-2&4\end{pmatrix}=\begin{pmatrix}1&3\\-1&2\end{pmatrix}\end{aligned}$$

**(3)** Check: $X+Y=\begin{pmatrix}4&2\\-2&6\end{pmatrix}=A$ and $X-Y=\begin{pmatrix}2&-4\\0&2\end{pmatrix}=B$.` },
    // Class 36 (26 Nov), added 29 Nov
    { src: 'Transpose, then combine', added: NOV29,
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
    { src: 'Simplify, then calculate', added: NOV29,
      stem: R`Let
$$A=\begin{pmatrix}1&0&2\\-1&3&1\end{pmatrix},\quad B=\begin{pmatrix}2&1&-1\\0&-2&1\end{pmatrix}$$
Calculate $3(A-2B)-2(A-B)$.`,
      parts: [],
      hint: R`Expand and collect first, as with numbers: the answer is one short combination of $A$ and $B$.`,
      answer: [R`$\mathord{A-4B=\begin{pmatrix}-7&-4&6\\-1&11&-3\end{pmatrix}}$`],
      sol: R`
**(1)** Expand and collect:
$$\begin{aligned}&3(A-2B)-2(A-B)\\&=3A-6B-2A+2B\\&=A-4B\end{aligned}$$

**(2)** With $\mathord{4B=\begin{pmatrix}8&4&-4\\0&-8&4\end{pmatrix}}$:
$$\begin{aligned}A-4B&=\begin{pmatrix}1-8&0-4&2+4\\-1-0&3+8&1-4\end{pmatrix}\\[4pt]&=\begin{pmatrix}-7&-4&6\\-1&11&-3\end{pmatrix}\end{aligned}$$` },
    { src: 'Which products are defined?', added: NOV29,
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
    { src: 'All the products', added: NOV29,
      stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}1&-1\\2&0\end{pmatrix},\quad B=\begin{pmatrix}0&1&2\\3&-1&1\end{pmatrix}\\[6pt]C=\begin{pmatrix}1\\0\\-2\end{pmatrix}\end{gathered}$$
Calculate every product of two of them (squares included) that can be defined.`,
      parts: [],
      hint: R`First find from the sizes which of the nine products are defined, then calculate only those.`,
      answer: [R`$\mathord{A^2=\begin{pmatrix}-1&-1\\2&-2\end{pmatrix}}$, $\mathord{AB=\begin{pmatrix}-3&2&1\\0&2&4\end{pmatrix}}$ and $\mathord{BC=\begin{pmatrix}-4\\1\end{pmatrix}}$; the other six are not defined.`],
      sol: R`
**(1)** The sizes: $A$ is $2\times2$, $B$ is $2\times3$ and $C$ is $3\times1$. Defined: $A^2$ ($2\times2$), $AB$ ($2\times3$) and $BC$ ($2\times1$). Not defined: $AC$, $BA$, $B^2$, $CA$, $CB$ and $C^2$.

**(2)** The square of $A$. For example, its top-left entry is $1\cdot1+(-1)\cdot2=-1$:
$$A^2=\begin{pmatrix}1&-1\\2&0\end{pmatrix}\begin{pmatrix}1&-1\\2&0\end{pmatrix}=\begin{pmatrix}-1&-1\\2&-2\end{pmatrix}$$

**(3)** Row by column, $AB$ is $2\times3$. For example, its top-left entry is $1\cdot0+(-1)\cdot3=-3$:
$$AB=\begin{pmatrix}-3&2&1\\0&2&4\end{pmatrix}$$

**(4)** $BC$ has one column: $0\cdot1+1\cdot0+2\cdot(-2)=-4$ and $3\cdot1+(-1)\cdot0+1\cdot(-2)=1$, so $\mathord{BC=\begin{pmatrix}-4\\1\end{pmatrix}}$.` },
    { src: 'AB and BA', added: NOV29,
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
    { src: 'Matrices that commute with A', added: NOV29,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&1\\0&1\end{pmatrix}}$. Find every matrix $\mathord{X=\begin{pmatrix}a&b\\c&d\end{pmatrix}}$ with $AX=XA$.`,
      parts: [],
      hint: R`Work out $AX$ and $XA$ with the letters, then set matching entries equal: four equations.`,
      answer: [R`$\mathord{X=\begin{pmatrix}a&b\\0&a\end{pmatrix}}$ for any numbers $a$ and $b$ (that is, $c=0$ and $d=a$)`],
      sol: R`
**(1)** Both products, row by column:
$$AX=\begin{pmatrix}a+c&b+d\\c&d\end{pmatrix},\quad XA=\begin{pmatrix}a&a+b\\c&c+d\end{pmatrix}$$

**(2)** Set matching entries equal:

- top-left: $a+c=a$, so $c=0$
- top-right: $b+d=a+b$, so $d=a$
- bottom-left: $c=c$, always true
- bottom-right: $d=c+d$, so $c=0$ again

**(3)** So $c=0$ and $d=a$, while $a$ and $b$ can be any numbers:
$$X=\begin{pmatrix}a&b\\0&a\end{pmatrix}$$
"Find every $X$" asks for this pattern with its free numbers, not for one matrix.` },
    { src: 'The square of a sum', added: NOV29,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&2\\0&1\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}1&0\\1&1\end{pmatrix}}$.`,
      parts: [R`Calculate $(A+B)^2$.`, R`Calculate $A^2+2AB+B^2$.`, R`Why are the two different?`],
      hint: R`For (1), add first and then square. For (3), expand $(A+B)(A+B)$ without changing the order of any product.`,
      answer: [R`(1) $\begin{pmatrix}6&8\\4&6\end{pmatrix}$`, R`(2) $\begin{pmatrix}8&8\\4&4\end{pmatrix}$`,
               R`(3) $(A+B)^2=A^2+AB+BA+B^2$, and here $AB\ne BA$: the difference is $\mathord{BA-AB=\begin{pmatrix}-2&0\\0&2\end{pmatrix}}$.`],
      sol: R`
**(1)** $\mathord{A+B=\begin{pmatrix}2&2\\1&2\end{pmatrix}}$, so
$$(A+B)^2=\begin{pmatrix}2&2\\1&2\end{pmatrix}\begin{pmatrix}2&2\\1&2\end{pmatrix}=\begin{pmatrix}6&8\\4&6\end{pmatrix}$$

**(2)** The pieces:
$$\begin{gathered}A^2=\begin{pmatrix}1&4\\0&1\end{pmatrix},\quad AB=\begin{pmatrix}3&2\\1&1\end{pmatrix}\\[6pt]B^2=\begin{pmatrix}1&0\\2&1\end{pmatrix}\end{gathered}$$
so
$$A^2+2AB+B^2=\begin{pmatrix}8&8\\4&4\end{pmatrix}$$

**(3)** With the order kept, $(A+B)^2=(A+B)(A+B)=A^2+AB+BA+B^2$. That is $A^2+2AB+B^2$ only if $BA=AB$, and here
$$BA=\begin{pmatrix}1&2\\1&3\end{pmatrix}\ne AB$$
The two answers differ by exactly $\mathord{BA-AB=\begin{pmatrix}-2&0\\0&2\end{pmatrix}}$.` },
    { src: 'Volume of a parallelepiped', added: NOV29,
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
$$\begin{aligned}&1\cdot(0\cdot4-1\cdot2)-2\cdot(2\cdot4-1\cdot3)\\&\quad+3\cdot(2\cdot2-0\cdot3)=-2-10+12=0\end{aligned}$$
The volume is $0$: in fact $\mathbf w=\mathbf u+\mathbf v$, so the three vectors lie in one plane and the box is flat.` },
    { src: '2 × 2 determinants', added: NOV29,
      stem: R`Calculate the determinant, or solve for $x$.`,
      parts: [R`$\begin{vmatrix}3&-2\\5&4\end{vmatrix}$`, R`$\begin{vmatrix}x&2\\3&x\end{vmatrix}=10$`],
      hint: R`Main diagonal multiplied, minus the other diagonal multiplied: $ad-bc$.`,
      answer: [R`(1) $22$`, R`(2) $x=4$ or $x=-4$`],
      sol: R`
**(1)** $3\cdot4-(-2)\cdot5=12+10=22$.

**(2)** $x\cdot x-2\cdot3=10$, so $x^2=16$ and $x=\pm4$.` },
    // Class 38 (30 Nov), from the sections set for it (Anton 1.4 and 1.7)
    { src: 'A product of zero', added: NOV30,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&2\\2&4\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}2&-4\\-1&2\end{pmatrix}}$.`,
      parts: [R`$AB$`, R`$BA$`, R`Find a matrix $C\ne B$ with $AC=AB$. What does it say about cancelling $A$?`],
      hint: R`Row times column, as always. For (3), look at (1): which $C$ makes $AC$ zero at once?`,
      answer: [R`(1) $\begin{pmatrix}0&0\\0&0\end{pmatrix}$`, R`(2) $\begin{pmatrix}-6&-12\\3&6\end{pmatrix}$`, R`(3) For example $C=O$: $AO=O=AB$, but $O\ne B$. So $AC=AB$ doesn't give $C=B$.`],
      sol: R`
**(1)** Row by column: $1\cdot2+2\cdot(-1)=0$, $1\cdot(-4)+2\cdot2=0$, $2\cdot2+4\cdot(-1)=0$ and $2\cdot(-4)+4\cdot2=0$. So
$$AB=\begin{pmatrix}0&0\\0&0\end{pmatrix}$$
although neither $A$ nor $B$ is $O$.

**(2)** The other way round, the rows of $B$ meet the columns of $A$: $2\cdot1+(-4)\cdot2=-6$ at the top left, and so on:
$$BA=\begin{pmatrix}-6&-12\\3&6\end{pmatrix}$$
So $BA\ne O$ even though $AB=O$.

**(3)** Take $C=O$: then $AC=O=AB$, but $C\ne B$ (any multiple $kB$ with $k\ne1$ works too). So $A$ can't be cancelled from $AC=AB$. Cancelling is allowed only when $A$ is invertible, and this $A$ isn't: $1\cdot4-2\cdot2=0$.` },
    { src: 'Inverses of 2 × 2 matrices', added: NOV30,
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
    { src: 'Solve a system with the inverse', added: NOV30,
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
    { src: 'AX = B and XA = B', added: NOV30,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&1\\1&1\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}3&0\\1&2\end{pmatrix}}$. Find the matrix $X$ with`,
      parts: [R`$AX=B$`, R`$XA=B$`],
      hint: R`Find $A^{-1}$ first, then multiply by it on the side where $A$ stands: $X=A^{-1}B$ or $X=BA^{-1}$.`,
      answer: [R`(1) $\begin{pmatrix}2&-2\\-1&4\end{pmatrix}$`, R`(2) $\begin{pmatrix}3&-3\\-1&3\end{pmatrix}$`],
      sol: R`
**(1)** $ad-bc=2-1=1$, so $\mathord{A^{-1}=\begin{pmatrix}1&-1\\-1&2\end{pmatrix}}$. $A$ stands on the left of $X$, so multiply both sides on the left by $A^{-1}$:
$$X=A^{-1}B=\begin{pmatrix}1&-1\\-1&2\end{pmatrix}\begin{pmatrix}3&0\\1&2\end{pmatrix}=\begin{pmatrix}2&-2\\-1&4\end{pmatrix}$$

**(2)** Now $A$ stands on the right of $X$, so multiply on the right:
$$X=BA^{-1}=\begin{pmatrix}3&0\\1&2\end{pmatrix}\begin{pmatrix}1&-1\\-1&2\end{pmatrix}=\begin{pmatrix}3&-3\\-1&3\end{pmatrix}$$
The two answers differ, because $A^{-1}B\ne BA^{-1}$. Check: $\mathord{\begin{pmatrix}3&-3\\-1&3\end{pmatrix}\begin{pmatrix}2&1\\1&1\end{pmatrix}=\begin{pmatrix}3&0\\1&2\end{pmatrix}}$.` },
    { src: 'The inverse of a product', added: NOV30,
      stem: R`Let $\mathord{A=\begin{pmatrix}1&2\\1&3\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}2&1\\3&2\end{pmatrix}}$.`,
      parts: [R`Find $A^{-1}$ and $B^{-1}$.`, R`Find $(AB)^{-1}$ in two ways: from $AB$, and as $B^{-1}A^{-1}$.`, R`Is $A^{-1}B^{-1}$ the same matrix?`, R`Find $(A^T)^{-1}$.`],
      hint: R`Both determinants are $1$. For (4), use $(A^T)^{-1}=(A^{-1})^T$.`,
      answer: [R`(1) $\mathord{A^{-1}=\begin{pmatrix}3&-2\\-1&1\end{pmatrix}}$, $\mathord{B^{-1}=\begin{pmatrix}2&-1\\-3&2\end{pmatrix}}$`, R`(2) $\begin{pmatrix}7&-5\\-11&8\end{pmatrix}$`,
               R`(3) No: $\mathord{A^{-1}B^{-1}=\begin{pmatrix}12&-7\\-5&3\end{pmatrix}}$`, R`(4) $\begin{pmatrix}3&-1\\-2&1\end{pmatrix}$`],
      sol: R`
**(1)** $ad-bc$ is $3-2=1$ for $A$ and $4-3=1$ for $B$, so
$$A^{-1}=\begin{pmatrix}3&-2\\-1&1\end{pmatrix},\quad B^{-1}=\begin{pmatrix}2&-1\\-3&2\end{pmatrix}$$

**(2)** First way: $\mathord{AB=\begin{pmatrix}8&5\\11&7\end{pmatrix}}$, with $ad-bc=56-55=1$, so $\mathord{(AB)^{-1}=\begin{pmatrix}7&-5\\-11&8\end{pmatrix}}$. Second way, in the reversed order:
$$B^{-1}A^{-1}=\begin{pmatrix}2&-1\\-3&2\end{pmatrix}\begin{pmatrix}3&-2\\-1&1\end{pmatrix}=\begin{pmatrix}7&-5\\-11&8\end{pmatrix}$$
The same matrix.

**(3)** In the order of the letters:
$$A^{-1}B^{-1}=\begin{pmatrix}12&-7\\-5&3\end{pmatrix}$$
That isn't $(AB)^{-1}$: the order has to reverse.

**(4)** $(A^T)^{-1}$ is the transpose of $A^{-1}$:
$$(A^T)^{-1}=(A^{-1})^T=\begin{pmatrix}3&-1\\-2&1\end{pmatrix}$$
The formula agrees: $\mathord{A^T=\begin{pmatrix}1&1\\2&3\end{pmatrix}}$ has $ad-bc=1$, and swapping and changing signs gives the same matrix.` },
    { src: 'A matrix polynomial', added: NOV30,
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
    { src: 'Diagonal matrices', added: NOV30,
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
    { src: 'Triangular matrices', added: NOV30,
      stem: R`Let
$$\begin{gathered}U=\begin{pmatrix}1&2&-1\\0&3&1\\0&0&-2\end{pmatrix},\quad V=\begin{pmatrix}2&0&1\\0&1&4\\0&0&1\end{pmatrix}\\[6pt]W=\begin{pmatrix}1&0&0\\4&0&0\\2&5&3\end{pmatrix}\end{gathered}$$`,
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
    { src: 'Symmetric matrices', added: NOV30,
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
    // Class 39 (1 Dec), written ahead of the class from its section (Anton 1.8)
    { src: 'A matrix transformation', added: NOV30,
      stem: R`Let $\mathord{A=\begin{pmatrix}2&-1&0\\1&3&-2\end{pmatrix}}$ and $T_A(\mathbf x)=A\mathbf x$.`,
      parts: [R`What are the domain and the codomain of $T_A$?`, R`Find $T_A(1,2,-1)$.`, R`Find $T_A(\mathbf e_1)$, $T_A(\mathbf e_2)$ and $T_A(\mathbf e_3)$.`],
      hint: R`An $m\times n$ matrix takes vectors with $n$ entries to vectors with $m$ entries. Write the vector as a column before multiplying.`,
      answer: [R`(1) Domain $\mathbb{R}^3$, codomain $\mathbb{R}^2$: $T_A:\mathbb{R}^3\to\mathbb{R}^2$`, R`(2) $(0,9)$`, R`(3) $(2,1)$, $(-1,3)$ and $(0,-2)$: the columns of $A$`],
      sol: R`
**(1)** $A$ is $2\times3$: it multiplies columns with $3$ entries and gives columns with $2$. So $T_A:\mathbb{R}^3\to\mathbb{R}^2$, with domain $\mathbb{R}^3$ and codomain $\mathbb{R}^2$.

**(2)** As a column:
$$A\begin{pmatrix}1\\2\\-1\end{pmatrix}=\begin{pmatrix}2-2+0\\1+6+2\end{pmatrix}=\begin{pmatrix}0\\9\end{pmatrix}$$
So $T_A(1,2,-1)=(0,9)$.

**(3)** $A\mathbf e_j$ is column $j$ of $A$, so $T_A(\mathbf e_1)=(2,1)$, $T_A(\mathbf e_2)=(-1,3)$ and $T_A(\mathbf e_3)=(0,-2)$. That is why $A$ is the standard matrix of $T_A$.` },
    { src: 'The standard matrix from a formula', added: NOV30,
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
    { src: 'Linear or not?', added: NOV30,
      stem: R`Which of these transformations are linear? Give the standard matrix of each one that is.`,
      parts: [R`$T(x,y)=(x+y,\ 2x)$`, R`$T(x,y)=(x+1,\ y)$`, R`$T(x,y)=(xy,\ x)$`, R`$T(x,y,z)=(z,\ x-y)$`],
      hint: R`Try $T(\mathbf 0)$ first. A linear $T$ has $T(k\mathbf u)=kT(\mathbf u)$: a constant or a product of the variables breaks it.`,
      answer: [R`(1) Linear: $\begin{pmatrix}1&1\\2&0\end{pmatrix}$`, R`(2) Not linear: $T(0,0)=(1,0)$`, R`(3) Not linear: $T(2,2)=(4,2)$, but $2T(1,1)=(2,2)$`, R`(4) Linear: $\begin{pmatrix}0&0&1\\1&-1&0\end{pmatrix}$`],
      sol: R`
**(1)** Each line is a sum of $x$ and $y$ times fixed numbers, so $T$ is a matrix transformation, and so linear:
$$T(x,y)=\begin{pmatrix}1&1\\2&0\end{pmatrix}\begin{pmatrix}x\\y\end{pmatrix}$$

**(2)** $T(0,0)=(1,0)\ne(0,0)$, but a linear $T$ sends $\mathbf 0$ to $\mathbf 0$. Not linear: a shift isn't a linear transformation.

**(3)** $T(0,0)=(0,0)$, so check the conditions. With $\mathbf u=(1,1)$: $T(1,1)=(1,1)$, but $T(2,2)=(4,2)\ne2T(1,1)=(2,2)$. Not linear: the product $xy$ grows like $k^2$, not like $k$.

**(4)** $T(\mathbf e_1)=(0,1)$, $T(\mathbf e_2)=(0,-1)$ and $T(\mathbf e_3)=(1,0)$, and $T(\mathbf x)=[T]\mathbf x$ with
$$[T]=\begin{pmatrix}0&0&1\\1&-1&0\end{pmatrix}$$
So $T$ is linear, from $\mathbb{R}^3$ to $\mathbb{R}^2$.` },
    { src: 'Operators on the plane', added: NOV30,
      stem: R`Find the standard matrix of each operator on $\mathbb{R}^2$, and the image of the point given.`,
      parts: [R`The reflection about the line $y=x$; the point $(3,-1)$.`, R`The orthogonal projection onto the $x$-axis; the point $(3,-1)$.`,
              R`The rotation through $\frac{\pi}{3}$, anticlockwise; the point $(2,0)$.`, R`The rotation through $\frac{\pi}{2}$, anticlockwise; the point $(1,2)$.`],
      hint: R`Find where $\mathbf e_1$ and $\mathbf e_2$ go, and write their images as columns. For (3), $\cos\frac{\pi}{3}=\frac{1}{2}$ and $\sin\frac{\pi}{3}=\frac{\sqrt3}{2}$.`,
      answer: [R`(1) $\begin{pmatrix}0&1\\1&0\end{pmatrix}$; $(-1,3)$`, R`(2) $\begin{pmatrix}1&0\\0&0\end{pmatrix}$; $(3,0)$`, R`(3) $\frac{1}{2}\begin{pmatrix}1&-\sqrt3\\\sqrt3&1\end{pmatrix}$; $(1,\sqrt3)$`, R`(4) $\begin{pmatrix}0&-1\\1&0\end{pmatrix}$; $(-2,1)$`],
      sol: R`
**(1)** The reflection about $y=x$ swaps the coordinates: $\mathbf e_1=(1,0)$ goes to $(0,1)$, and $\mathbf e_2$ to $(1,0)$. So
$$\begin{pmatrix}0&1\\1&0\end{pmatrix}\begin{pmatrix}3\\-1\end{pmatrix}=\begin{pmatrix}-1\\3\end{pmatrix}$$

**(2)** The projection keeps $x$ and drops $y$: $\mathbf e_1\mapsto(1,0)$ and $\mathbf e_2\mapsto(0,0)$. So
$$\begin{pmatrix}1&0\\0&0\end{pmatrix}\begin{pmatrix}3\\-1\end{pmatrix}=\begin{pmatrix}3\\0\end{pmatrix}$$
$(3,0)$ is the foot of the perpendicular from $(3,-1)$ to the $x$-axis.

**(3)** With $\cos\frac{\pi}{3}=\frac{1}{2}$ and $\sin\frac{\pi}{3}=\frac{\sqrt3}{2}$:
$$R_{\pi/3}=\begin{pmatrix}\frac{1}{2}&-\frac{\sqrt3}{2}\\\frac{\sqrt3}{2}&\frac{1}{2}\end{pmatrix}=\frac{1}{2}\begin{pmatrix}1&-\sqrt3\\\sqrt3&1\end{pmatrix}$$
So $(2,0)$ goes to $\frac{1}{2}(2,2\sqrt3)=(1,\sqrt3)$: still at distance $2$ from the origin, now at the angle $\frac{\pi}{3}$.

**(4)** $\cos\frac{\pi}{2}=0$ and $\sin\frac{\pi}{2}=1$, so
$$R_{\pi/2}=\begin{pmatrix}0&-1\\1&0\end{pmatrix},\qquad (1,2)\mapsto(-2,1)$$
A quarter turn sends $(x,y)$ to $(-y,x)$.` },
    { src: 'A linear T from two images', added: NOV30,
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
    // Class 40 (3 Dec), added 10 Dec: the Cayley–Hamilton theorem
    { src: 'The Cayley–Hamilton theorem', added: DEC10,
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
    { src: 'A polynomial in A', added: DEC10,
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
  ],
  // Determinants (Classes 41–43, 4–8 Dec), added 10 Dec
  u2: [
    { src: 'Triangular determinants', added: DEC10,
      stem: R`Find each determinant.`,
      parts: [R`$\begin{vmatrix}3&0&0\\-2&-1&0\\5&4&2\end{vmatrix}$`, R`$\begin{vmatrix}2&7&-1&4\\0&-3&5&1\\0&0&1&8\\0&0&0&-2\end{vmatrix}$`, R`$\begin{vmatrix}4&1&3\\0&0&2\\0&0&5\end{vmatrix}$`],
      hint: R`A triangular determinant is the product of its diagonal.`,
      answer: [R`(1) $-6$`, R`(2) $12$`, R`(3) $0$`],
      sol: R`
**(1)** Lower triangular: $3\cdot(-1)\cdot2=-6$.

**(2)** Upper triangular: $2\cdot(-3)\cdot1\cdot(-2)=12$.

**(3)** Upper triangular with a $0$ on the diagonal: $4\cdot0\cdot5=0$. (Rows 2 and 3 are also multiples of each other.)` },
    { src: 'Minors, cofactors and expansion', added: DEC10,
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
    { src: 'Pick the best column', added: DEC10,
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
    { src: 'Row reduce to a triangle', added: DEC10,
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
    { src: 'Spot the zero', added: DEC10,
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
    { src: 'Rules of determinants', added: DEC10,
      stem: R`$A$ and $B$ are $3\times3$ matrices with $|A|=2$ and $|B|=-3$. Find`,
      parts: [R`$|AB|$`, R`$|2A|$`, R`$|A^{-1}B|$`, R`$|B^TA^3|$`],
      hint: R`$|AB|=|A||B|$, $|kA|=k^3|A|$ for a $3\times3$, $|A^{-1}|=\frac{1}{|A|}$ and $|B^T|=|B|$.`,
      answer: [R`(1) $-6$`, R`(2) $16$`, R`(3) $-\frac{3}{2}$`, R`(4) $-24$`],
      sol: R`
**(1)** $|AB|=|A||B|=2\cdot(-3)=-6$.

**(2)** All three rows are doubled: $|2A|=2^3\cdot2=16$.

**(3)** $|A^{-1}B|=\frac{1}{|A|}\cdot|B|=\frac{-3}{2}=-\frac{3}{2}$.

**(4)** $|B^TA^3|=|B|\cdot|A|^3=-3\cdot8=-24$.` },
    { src: 'When is it invertible?', added: DEC10,
      stem: R`Let $\mathord{A=\begin{pmatrix}k&2&1\\2&k&1\\1&1&1\end{pmatrix}}$.`,
      parts: [R`Find $|A|$ in terms of $k$.`, R`For which $k$ does $A$ have no inverse?`],
      hint: R`$A$ has an inverse exactly when $|A|\ne0$.`,
      answer: [R`(1) $|A|=k^2-2k=k(k-2)$`, R`(2) $k=0$ and $k=2$`],
      sol: R`
**(1)** Along row 1:
$$\begin{aligned}|A|&=k(k-1)-2(2-1)+1(2-k)\\&=k^2-k-2+2-k=k^2-2k\end{aligned}$$

**(2)** $A$ has no inverse when $|A|=k(k-2)=0$: $k=0$ or $k=2$. Check: with $k=2$, rows 1 and 2 are both $(2,2,1)$.` },
  ],
};
