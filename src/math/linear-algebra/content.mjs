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
// A block still to come has `upcoming: true` and shows as a greyed-out Summary tile.
// Markup: $inline$, $$display$$, **bold**, "- " list items (continuation lines join the item),
// blank line = new block. Every answer here is checked in verify.py (this folder).
const R = String.raw;
const NOV24 = '2026-11-24';
const NOV29 = '2026-11-29';

export const units = [
  {
    id: 'u1', quiz: 'Quiz 11', quizDays: { '11': 'Classes 35 & 36' }, starred: true, days: 'Classes 35–40', dates: '24 Nov – 3 Dec', added: NOV29,
    title: 'Introduction to matrices',
    intro: R`Six classes, 24 Nov to 3 Dec. Notes so far: Classes 35 and 36 (24 and 26 Nov), on sums, differences and scalar multiples, the transpose, products of matrices and a first look at determinants. Class 37 (27 Nov) was a MATLAB session for Introduction to Numerical Analysis Programming, with Quiz 11 on Classes 35 and 36. The rest follow after each class.`,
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
$$V=|\mathbf a\cdot(\mathbf b\times\mathbf c)|$$`,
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
- A volume is $|\mathbf a\cdot(\mathbf b\times\mathbf c)|$: a negative triple product only means the other orientation.`,
  },
  { id: 'u2', upcoming: true, days: 'Classes 41–46', dates: '4–14 Dec', title: 'Determinants' },
  { id: 'u3', upcoming: true, days: 'Classes 47–52', dates: '15–24 Dec', title: 'Simultaneous linear equations' },
  { id: 'u4', upcoming: true, days: 'Classes 54–59', dates: '4–15 Jan', title: 'Application' },
];

export const habits = R`
- Write each matrix's size ($m\times n$) next to it before you add, subtract or compare: matrices of different sizes can't be added and are never equal.
- Work one position at a time, and write every sign: $2a_{ij}-3b_{ij}$ with $b_{ij}<0$ becomes a sum.
- For a matrix equation such as $2X-A=B$, solve for $X$ first, $\mathord{X=\frac{1}{2}(A+B)}$, then work out the entries.
- Before multiplying, write the sizes $(m\times n)(n\times p)$ under the product: the inner numbers must match.
- For "all products of two matrices", check every pair in both orders, squares included, before calculating anything.
- Keep entries exact: fractions such as $\frac{3}{2}$, not decimals.`;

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
  ],
};
