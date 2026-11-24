// Content for the Linear Algebra page (math/linear-algebra/, the Linear Algebra part of CLA1). Units follow the
// schedule slide of the first Linear Algebra class (24 Nov 2026): four blocks of six classes, each with its class
// numbers and dates. Introduction to matrices is Classes 35–40 (24 Nov – 3 Dec), Determinants 41–46 (4–14 Dec) and
// Simultaneous linear equations 47–52 (15–24 Dec). The midterm, the "Christmas exam", is Class 53 (25 Dec). After it
// come Application, 54–59 (4–15 Jan), and a wrap-up for the final, Class 60 (18 Jan).
// One unit per block: its `days` are its class numbers ("Classes 35–40"), and it grows after each class, with its
// `added` moved to that day so it is New again. In-class quizzes come almost every two classes, but irregularly: each
// next date is announced after a quiz (the first is on 27 Nov, Class 37). `starred` marks a block with a quiz announced.
// A block still to come has `upcoming: true` and shows as a greyed-out Summary tile.
// Markup: $inline$, $$display$$, **bold**, "- " list items (continuation lines join the item),
// blank line = new block. Every answer here is checked in verify.py (this folder).
const R = String.raw;
const NOV24 = '2026-11-24';

export const units = [
  {
    id: 'u1', quiz: null, starred: true, days: 'Classes 35–40', dates: '24 Nov – 3 Dec', added: NOV24,
    title: 'Introduction to matrices',
    intro: R`Six classes, 24 Nov to 3 Dec. Notes so far: Class 35 (24 Nov), on sums, differences and scalar multiples. The rest follow after each class. The first in-class quiz is on 27 Nov (Class 37).`,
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
- **Equality:** $A=B$ exactly when $A$ and $B$ have the same size and $a_{ij}=b_{ij}$ for every $i$ and $j$. So an equation between two $m\times n$ matrices is $mn$ equations, one per entry.`,
    watch: R`
- Matrices of different sizes can't be added, subtracted or equal: $A+B$ for a $2\times3$ and a $3\times2$ matrix is not defined. Don't fill the gaps with zeros.
- $a_{ij}$ is row $i$, column $j$: $a_{23}$ is in the second row and the third column, not the other way round.
- $rA$ multiplies every entry of $A$ by $r$, not just one row or one column.
- In $2A-3B$ the minus goes to every entry of $3B$: a negative $b_{ij}$ turns into a plus, as in $2\cdot1-3\cdot(-1)=2+3$.
- An equation between matrices needs every entry to match. If one pair can't match (say $2$ on one side and $4$ on the other), there is no solution.`,
  },
  { id: 'u2', upcoming: true, days: 'Classes 41–46', dates: '4–14 Dec', title: 'Determinants' },
  { id: 'u3', upcoming: true, days: 'Classes 47–52', dates: '15–24 Dec', title: 'Simultaneous linear equations' },
  { id: 'u4', upcoming: true, days: 'Classes 54–59', dates: '4–15 Jan', title: 'Application' },
];

export const habits = R`
- Write each matrix's size ($m\times n$) next to it before you add, subtract or compare: matrices of different sizes can't be added and are never equal.
- Work one position at a time, and write every sign: $2a_{ij}-3b_{ij}$ with $b_{ij}<0$ becomes a sum.
- For a matrix equation such as $2X-A=B$, solve for $X$ first, $\mathord{X=\frac{1}{2}(A+B)}$, then work out the entries.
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
      parts: [R`$\begin{pmatrix}x+y&3\\2z&x-y\end{pmatrix}=\begin{pmatrix}7&3\\-4&1\end{pmatrix}$`, R`$\begin{pmatrix}a+1&2\\0&a\end{pmatrix}=\begin{pmatrix}3&2\\0&1\end{pmatrix}$`],
      hint: R`Equal matrices have equal entries: write one equation for each position.`,
      answer: [R`(1) $x=4$, $y=3$, $z=-2$`, R`(2) No solution`],
      sol: R`
Both sides are $2\times2$ each time, so each matrix equation means four equations, one per entry.

**(1)** The entries give $x+y=7$, $3=3$, $2z=-4$ and $x-y=1$. Adding the first and the last: $2x=8$, so $x=4$ and $y=3$. From $2z=-4$, $z=-2$.

**(2)** The top-left entries give $a+1=3$, so $a=2$. The bottom-right entries give $a=1$. Both can't hold, so there is no solution: the two matrices are never equal.` },
    { src: 'Solve for a matrix', added: NOV24,
      stem: R`Let $A=\begin{pmatrix}1&-4\\6&0\end{pmatrix}$ and $B=\begin{pmatrix}2&1\\0&-3\end{pmatrix}$. Find the matrix $X$ with $3X+A=2B$.`,
      parts: [],
      hint: R`Solve for $X$ as with numbers first: $X=\frac{1}{3}(2B-A)$.`,
      answer: [R`$X=\begin{pmatrix}1&2\\-2&-2\end{pmatrix}$`],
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
      stem: R`Find the matrices $X$ and $Y$ with $X+Y=A$ and $X-Y=B$, where $A=\begin{pmatrix}4&2\\-2&6\end{pmatrix}$ and $B=\begin{pmatrix}2&-4\\0&2\end{pmatrix}$.`,
      parts: [],
      hint: R`Add the two equations to get $2X$, and subtract them to get $2Y$, as with two numbers.`,
      answer: [R`$X=\begin{pmatrix}3&-1\\-1&4\end{pmatrix}$, $Y=\begin{pmatrix}1&3\\-1&2\end{pmatrix}$`],
      sol: R`
**(1)** Adding the equations gives $2X=A+B$, and subtracting them gives $2Y=A-B$. So
$$X=\frac{1}{2}(A+B),\qquad Y=\frac{1}{2}(A-B)$$

**(2)** Work them out:
$$\begin{aligned}X&=\frac{1}{2}\begin{pmatrix}6&-2\\-2&8\end{pmatrix}=\begin{pmatrix}3&-1\\-1&4\end{pmatrix}\\[4pt]Y&=\frac{1}{2}\begin{pmatrix}2&6\\-2&4\end{pmatrix}=\begin{pmatrix}1&3\\-1&2\end{pmatrix}\end{aligned}$$

**(3)** Check: $X+Y=\begin{pmatrix}4&2\\-2&6\end{pmatrix}=A$ and $X-Y=\begin{pmatrix}2&-4\\0&2\end{pmatrix}=B$.` },
  ],
};
