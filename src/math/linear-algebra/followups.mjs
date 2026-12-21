// Follow-up quizzes for the Linear Algebra page: A uses the same skills as the in-class quiz with new numbers, and B
// targets the usual slips. Like the in-class sheets, they number their questions [1], [2] … and print no points.
// Every answer is checked in verify.py (this folder).
const R = String.raw;
const NOV29 = '2026-11-29';
const DEC8 = '2026-12-08';
const DEC10 = '2026-12-10';
const DEC14 = '2026-12-14';
const DEC17 = '2026-12-17';
const DEC21 = '2026-12-21';

export const followups = {
  '11': [
    { added: NOV29, focus: 'Each question mirrors Quiz 11 with new numbers.', qs: [
      { label: '[1]', pts: '', stem: R`Matrices $\mathord{A=\begin{pmatrix}3&-1&2\\0&4&-1\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}1&2&-2\\-3&0&1\end{pmatrix}}$ are given.`,
        parts: [R`What is the size of matrix $A$?`, R`Write the transposed matrix of $A$.`, R`Calculate $A-B$.`, R`Calculate $3(A+B)-2(2A-B)$.`],
        answer: [R`(1) $2\times3$`, R`(2) $\mathord{A^T=\begin{pmatrix}3&0\\-1&4\\2&-1\end{pmatrix}}$`, R`(3) $\begin{pmatrix}2&-3&4\\3&4&-2\end{pmatrix}$`,
                 R`(4) $\begin{pmatrix}2&11&-12\\-15&-4&6\end{pmatrix}$`],
        sol: R`
**(1)** $2$ rows and $3$ columns: a $2\times3$ matrix.

**(2)** Rows become columns, so $A^T$ is $3\times2$:
$$A^T=\begin{pmatrix}3&0\\-1&4\\2&-1\end{pmatrix}$$

**(3)** Subtract matching entries:
$$\begin{aligned}A-B&=\begin{pmatrix}3-1&-1-2&2+2\\0+3&4-0&-1-1\end{pmatrix}\\[4pt]&=\begin{pmatrix}2&-3&4\\3&4&-2\end{pmatrix}\end{aligned}$$

**(4)** Simplify first:
$$\begin{aligned}&3(A+B)-2(2A-B)\\&=3A+3B-4A+2B\\&=-A+5B\end{aligned}$$
Then entry by entry:
$$\begin{aligned}&-A+5B\\&=\begin{pmatrix}-3+5&1+10&-2-10\\0-15&-4+0&1+5\end{pmatrix}\\[4pt]&=\begin{pmatrix}2&11&-12\\-15&-4&6\end{pmatrix}\end{aligned}$$` },
      { label: '[2]', pts: '', stem: R`A parallelepiped has the edges $\mathord{\mathbf a=\begin{pmatrix}1\\2\\0\end{pmatrix}}$, $\mathord{\mathbf b=\begin{pmatrix}0\\1\\3\end{pmatrix}}$ and $\mathord{\mathbf c=\begin{pmatrix}2\\1\\1\end{pmatrix}}$ from one corner. Find its volume with the scalar triple product.`,
        parts: [],
        answer: [R`$10$ (the scalar triple product $\mathbf a\cdot(\mathbf b\times\mathbf c)$ is $10$)`],
        sol: R`
**(1)** The cross product:
$$\mathbf b\times\mathbf c=\begin{pmatrix}1\cdot1-3\cdot1\\3\cdot2-0\cdot1\\0\cdot1-1\cdot2\end{pmatrix}=\begin{pmatrix}-2\\6\\-2\end{pmatrix}$$

**(2)** The dot product with $\mathbf a=(1,2,0)$:
$$\mathbf a\cdot(\mathbf b\times\mathbf c)=-2+12+0=10$$
It is the determinant with rows $\mathbf a$, $\mathbf b$, $\mathbf c$ too.

**(3)** It is positive already, so the volume is $10$.` },
      { label: '[3]', pts: '', stem: R`Matrices $\mathord{A=\begin{pmatrix}1&0&-1\\2&1&0\end{pmatrix}}$, $\mathord{B=\begin{pmatrix}0&1\\-1&2\end{pmatrix}}$ and $\mathord{C=\begin{pmatrix}3\\-1\end{pmatrix}}$ are given. Calculate every product of two of them (squares included) that can be defined.`,
        parts: [],
        answer: [R`$\mathord{BA=\begin{pmatrix}2&1&0\\3&2&1\end{pmatrix}}$, $\mathord{B^2=\begin{pmatrix}-1&2\\-2&3\end{pmatrix}}$ and $\mathord{BC=\begin{pmatrix}-1\\-5\end{pmatrix}}$; the other six are not defined.`],
        sol: R`
**(1)** The sizes: $A$ is $2\times3$, $B$ is $2\times2$ and $C$ is $2\times1$. Only $B$ has $2$ columns, and every matrix has $2$ rows, so a product is defined exactly when $B$ is on the left.

- $BA$: $(2\times2)(2\times3)$, a $2\times3$ matrix
- $B^2$: $(2\times2)(2\times2)$, a $2\times2$ matrix
- $BC$: $(2\times2)(2\times1)$, a $2\times1$ matrix
- $A^2$, $AB$, $AC$, $CA$, $CB$ and $C^2$: not defined

**(2)** Row by column. For example, the top-left entry of $BA$ is $0\cdot1+1\cdot2=2$:
$$BA=\begin{pmatrix}2&1&0\\3&2&1\end{pmatrix}$$

**(3)** The square of $B$:
$$B^2=\begin{pmatrix}0&1\\-1&2\end{pmatrix}\begin{pmatrix}0&1\\-1&2\end{pmatrix}=\begin{pmatrix}-1&2\\-2&3\end{pmatrix}$$

**(4)** $BC$ has one column: $0\cdot3+1\cdot(-1)=-1$ and $(-1)\cdot3+2\cdot(-1)=-5$, so $\mathord{BC=\begin{pmatrix}-1\\-5\end{pmatrix}}$.` },
    ] },
    { added: NOV29, focus: 'Targets the usual slips: rows and columns swapped in a size or a transpose, a minus sign that has to reach every term, a negative triple product given as the volume, and the order of a product (PQ and QP can even have different sizes).', qs: [
      { label: '[1]', pts: '', stem: R`Matrices $\mathord{A=\begin{pmatrix}2&-1\\0&3\\-4&1\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}1&1\\-2&0\\3&-1\end{pmatrix}}$ are given.`,
        parts: [R`What is the size of matrix $A$?`, R`Write the transposed matrix of $A$.`, R`Calculate $A-3(A-B)$.`],
        answer: [R`(1) $3\times2$`, R`(2) $\mathord{A^T=\begin{pmatrix}2&0&-4\\-1&3&1\end{pmatrix}}$`, R`(3) $\begin{pmatrix}-1&5\\-6&-6\\17&-5\end{pmatrix}$`],
        sol: R`
**(1)** $3$ rows and $2$ columns: a $3\times2$ matrix. Rows always come first, so it is not $2\times3$.

**(2)** The columns of $A$ become the rows of $A^T$, a $2\times3$ matrix:
$$A^T=\begin{pmatrix}2&0&-4\\-1&3&1\end{pmatrix}$$

**(3)** The minus sign reaches both terms in the bracket: $A-3(A-B)=A-3A+3B=-2A+3B$. Then
$$\begin{aligned}-2A+3B&=\begin{pmatrix}-4+3&2+3\\0-6&-6+0\\8+9&-2-3\end{pmatrix}\\[4pt]&=\begin{pmatrix}-1&5\\-6&-6\\17&-5\end{pmatrix}\end{aligned}$$
A common slip is $A-3A-3B$, which gives $-2A-3B$ instead.` },
      { label: '[2]', pts: '', stem: R`Find the volume of the parallelepiped with the edges $\mathord{\mathbf a=\begin{pmatrix}1\\0\\2\end{pmatrix}}$, $\mathord{\mathbf b=\begin{pmatrix}0\\1\\1\end{pmatrix}}$ and $\mathord{\mathbf c=\begin{pmatrix}1\\1\\0\end{pmatrix}}$ from one corner.`,
        parts: [],
        answer: [R`$3$ (the scalar triple product is $-3$)`],
        sol: R`
**(1)** The cross product:
$$\mathbf b\times\mathbf c=\begin{pmatrix}1\cdot0-1\cdot1\\1\cdot1-0\cdot0\\0\cdot1-1\cdot1\end{pmatrix}=\begin{pmatrix}-1\\1\\-1\end{pmatrix}$$

**(2)** The dot product with $\mathbf a=(1,0,2)$:
$$\mathbf a\cdot(\mathbf b\times\mathbf c)=-1+0-2=-3$$

**(3)** A volume is never negative: it is $|-3|=3$. The minus sign only means that $\mathbf a$, $\mathbf b$, $\mathbf c$ turn the other way round, so the answer is $3$, not $-3$.` },
      { label: '[3]', pts: '', stem: R`Matrices $\mathord{P=\begin{pmatrix}1&2\end{pmatrix}}$, $\mathord{Q=\begin{pmatrix}3\\-1\end{pmatrix}}$ and $\mathord{R=\begin{pmatrix}1&0\\2&-1\end{pmatrix}}$ are given. Calculate every product of two of them (squares included) that can be defined.`,
        parts: [],
        answer: [R`$\mathord{PQ=\begin{pmatrix}1\end{pmatrix}}$, $\mathord{PR=\begin{pmatrix}5&-2\end{pmatrix}}$, $\mathord{QP=\begin{pmatrix}3&6\\-1&-2\end{pmatrix}}$, $\mathord{RQ=\begin{pmatrix}3\\7\end{pmatrix}}$ and $\mathord{R^2=\begin{pmatrix}1&0\\0&1\end{pmatrix}}$; $P^2$, $Q^2$, $QR$ and $RP$ are not defined.`],
        sol: R`
**(1)** The sizes: $P$ is $1\times2$, $Q$ is $2\times1$ and $R$ is $2\times2$. Check every pair in both orders, since $XY$ and $YX$ are different products:

- $PQ$: $(1\times2)(2\times1)$, a $1\times1$ matrix
- $QP$: $(2\times1)(1\times2)$, a $2\times2$ matrix
- $PR$: $(1\times2)(2\times2)$, a $1\times2$ matrix
- $RQ$: $(2\times2)(2\times1)$, a $2\times1$ matrix
- $R^2$: $(2\times2)(2\times2)$, a $2\times2$ matrix
- $P^2$, $Q^2$, $QR$ and $RP$: not defined. A square needs a square matrix.

**(2)** $PQ$ is one number in brackets: $1\cdot3+2\cdot(-1)=1$, so $\mathord{PQ=\begin{pmatrix}1\end{pmatrix}}$. The other way round, $QP$ is a whole $2\times2$ matrix:
$$QP=\begin{pmatrix}3\cdot1&3\cdot2\\-1\cdot1&-1\cdot2\end{pmatrix}=\begin{pmatrix}3&6\\-1&-2\end{pmatrix}$$

**(3)** $PR$ has one row: $1\cdot1+2\cdot2=5$ and $1\cdot0+2\cdot(-1)=-2$, so $\mathord{PR=\begin{pmatrix}5&-2\end{pmatrix}}$. $RQ$ has one column: $1\cdot3+0\cdot(-1)=3$ and $2\cdot3+(-1)\cdot(-1)=7$, so $\mathord{RQ=\begin{pmatrix}3\\7\end{pmatrix}}$.

**(4)** The square of $R$ is the identity matrix:
$$R^2=\begin{pmatrix}1&0\\2&-1\end{pmatrix}\begin{pmatrix}1&0\\2&-1\end{pmatrix}=\begin{pmatrix}1&0\\0&1\end{pmatrix}$$` },
    ] },
  ],
  '12': [
    { added: DEC8, focus: 'Each question mirrors Quiz 12 with new numbers.', qs: [
      { label: '[1]', pts: '', stem: R`3 matrices are given as follows.
$$\begin{gathered}A=\begin{pmatrix}2&3\\1&4\end{pmatrix},\\[4pt]B=\begin{pmatrix}2+i&-1\\3i&4\\0&1-i\end{pmatrix},\\[4pt]C=\frac{1}{a}\begin{pmatrix}3&4\\b&-3\end{pmatrix}\end{gathered}$$`,
        parts: [R`Find the inverse matrix of $A$.`, R`Find the Hermitian conjugate of $B$.`, R`Find the real numbers $a$ and $b$ that make $C$ an orthogonal matrix, with $a>0$.`],
        answer: [R`(1) $\mathord{A^{-1}=\frac{1}{5}\begin{pmatrix}4&-3\\-1&2\end{pmatrix}}$`, R`(2) $\mathord{B^*=\begin{pmatrix}2-i&-3i&0\\-1&4&1+i\end{pmatrix}}$`, R`(3) $a=5$, $b=4$`],
        sol: R`
**(1)** $|A|=2\cdot4-3\cdot1=5$. Swap the diagonal entries, change the sign of the other two and divide by $5$:
$$A^{-1}=\frac{1}{5}\begin{pmatrix}4&-3\\-1&2\end{pmatrix}$$

**(2)** Transpose, then conjugate every entry ($i\to-i$). $B$ is $3\times2$, so $B^*$ is $2\times3$:
$$B^*=\begin{pmatrix}2-i&-3i&0\\-1&4&1+i\end{pmatrix}$$

**(3)** With $\mathord{C=\frac{1}{a}M}$:
$$\begin{aligned}C^TC&=\frac{1}{a^2}\begin{pmatrix}3&b\\4&-3\end{pmatrix}\begin{pmatrix}3&4\\b&-3\end{pmatrix}\\&=\frac{1}{a^2}\begin{pmatrix}9+b^2&12-3b\\12-3b&25\end{pmatrix}\end{aligned}$$

**(4)** $12-3b=0$ gives $b=4$; then $\frac{25}{a^2}=1$, so $a^2=25$ and $a=5$ (as $a>0$).` },
      { label: '[2]', pts: '', stem: R`On the $xy$-plane, the points $\mathrm P(2,1)$ and $\mathrm Q(1,3)$ move to $\mathrm P'(a,3)$ and $\mathrm Q'(-1,b)$ by a linear transformation $f$.`,
        parts: [R`Find the point $\mathrm R$ with $\overrightarrow{\mathrm{OR}}=\overrightarrow{\mathrm{OP}}+\overrightarrow{\mathrm{OQ}}$.`, R`$f$ moves $\mathrm R$ to $\mathrm R'(2,7)$. Find $a$ and $b$.`, R`Find the representation matrix of $f$.`, R`Find the point $\mathrm S$ that $f$ moves to $\mathrm S'(4,5)$.`],
        answer: [R`(1) $\mathrm R(3,4)$`, R`(2) $a=3$, $b=4$`, R`(3) $\mathord{A=\begin{pmatrix}2&-1\\1&1\end{pmatrix}}$`, R`(4) $\mathrm S(3,2)$`],
        sol: R`
**(1)** $\overrightarrow{\mathrm{OR}}=(2,1)+(1,3)=(3,4)$.

**(2)** $f$ is linear, so $f(\mathrm R)=f(\mathrm P)+f(\mathrm Q)$: $(2,7)=(a-1,\,3+b)$. So $a=3$ and $b=4$.

**(3)** $A=M'M^{-1}$ with the points in the columns of $M$ and their images in those of $M'$:
$$M=\begin{pmatrix}2&1\\1&3\end{pmatrix},\qquad M'=\begin{pmatrix}3&-1\\3&4\end{pmatrix}$$
$|M|=6-1=5$, so
$$M^{-1}=\frac{1}{5}\begin{pmatrix}3&-1\\-1&2\end{pmatrix}$$

**(4)** Multiply:
$$\begin{aligned}A=M'M^{-1}&=\frac{1}{5}\begin{pmatrix}9+1&-3-2\\9-4&-3+8\end{pmatrix}\\&=\begin{pmatrix}2&-1\\1&1\end{pmatrix}\end{aligned}$$

**(5)** $|A|=2+1=3$, so
$$\begin{gathered}A^{-1}=\frac{1}{3}\begin{pmatrix}1&1\\-1&2\end{pmatrix}\\A^{-1}\begin{pmatrix}4\\5\end{pmatrix}=\begin{pmatrix}3\\2\end{pmatrix}\end{gathered}$$
So $\mathrm S(3,2)$. Check: $A$ sends $(3,2)$ to $(6-2,\,3+2)=(4,5)$.` },
      { label: '[3]', pts: '', stem: R`The matrix
$$H=\begin{pmatrix}a+2&b+ci&2ai\\d-abi&3c+ei&ad+bi\\ci&b-2-di&c+d\end{pmatrix}$$
is Hermitian, and $a$, $b$, $c$, $d$ and $e$ are real numbers.`,
        parts: [R`When $a=0$, find $b$, $c$, $d$ and $e$.`, R`When $a\ne0$, find $a$, $b$, $c$, $d$ and $e$.`],
        answer: [R`(1) $b=2$, $c=0$, $d=2$, $e=0$`, R`(2) $a=2$, $b=-2$, $c=-4$, $d=-2$, $e=0$`],
        sol: R`
**(1)** Hermitian: the diagonal is real, and each entry below the diagonal is the conjugate of its mirror image.

- $(2,2)$: $3c+ei$ is real, so $e=0$
- $(1,2)$ and $(2,1)$: $d-abi=b-ci$, so $d=b$ and $ab=c$
- $(1,3)$ and $(3,1)$: $ci=-2ai$, so $c=-2a$
- $(2,3)$ and $(3,2)$: $b-2-di=ad-bi$, so $b-2=ad$ and $d=b$

**(2)** When $a=0$: $c=0$, and $b-2=0$, so $b=d=2$, $e=0$.

**(3)** When $a\ne0$: $ab=-2a$ gives $b=-2$, so $d=-2$; then $b-2=ad$ reads $-4=-2a$, so $a=2$, and $c=-2a=-4$, $e=0$.` },
    ] },
    { added: DEC8, focus: 'Targets the usual slips: the sign of |A| in a 2 × 2 inverse, a Hermitian conjugate that is only transposed, a² = 5 read as a = 5, the order in M′M⁻¹, and a point found by applying f instead of undoing it.', qs: [
      { label: '[1]', pts: '', stem: R`Matrices $\mathord{A=\begin{pmatrix}4&2\\3&1\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}1+i&2i\\3&-i\end{pmatrix}}$ are given.`,
        parts: [R`Find the inverse matrix of $A$.`, R`Find the transposed matrix $B^T$.`, R`Find the Hermitian conjugate $B^*$.`],
        answer: [R`(1) $\mathord{A^{-1}=\begin{pmatrix}-\frac{1}{2}&1\\\frac{3}{2}&-2\end{pmatrix}}$`, R`(2) $\mathord{B^T=\begin{pmatrix}1+i&3\\2i&-i\end{pmatrix}}$`, R`(3) $\mathord{B^*=\begin{pmatrix}1-i&3\\-2i&i\end{pmatrix}}$`],
        sol: R`
**(1)** $|A|=4\cdot1-2\cdot3=-2$: negative, and the sign matters.
$$A^{-1}=\frac{1}{-2}\begin{pmatrix}1&-2\\-3&4\end{pmatrix}=\begin{pmatrix}-\frac{1}{2}&1\\\frac{3}{2}&-2\end{pmatrix}$$
A common slip is to divide by $2$ and get the right matrix with every sign flipped.

**(2)** The transpose only swaps rows and columns:
$$B^T=\begin{pmatrix}1+i&3\\2i&-i\end{pmatrix}$$

**(3)** The Hermitian conjugate also conjugates every entry, so it is not $B^T$ here:
$$B^*=\overline{B}^{\,T}=\begin{pmatrix}1-i&3\\-2i&i\end{pmatrix}$$` },
      { label: '[2]', pts: '', stem: R`Find the real numbers $a>0$ and $b$ that make $\mathord{C=\frac{1}{a}\begin{pmatrix}1&2\\b&-1\end{pmatrix}}$ an orthogonal matrix.`,
        parts: [],
        answer: [R`$a=\sqrt{5}$, $b=2$`],
        sol: R`
**(1)** With $\mathord{C=\frac{1}{a}M}$:
$$\begin{aligned}C^TC&=\frac{1}{a^2}\begin{pmatrix}1&b\\2&-1\end{pmatrix}\begin{pmatrix}1&2\\b&-1\end{pmatrix}\\&=\frac{1}{a^2}\begin{pmatrix}1+b^2&2-b\\2-b&5\end{pmatrix}\end{aligned}$$

**(2)** For $C^TC=I$: $2-b=0$, so $b=2$, and $\frac{5}{a^2}=1$, so $a^2=5$.

**(3)** So $a=\sqrt{5}$, not $5$: the factor in front of $M$ is squared in $C^TC$. And $a=-\sqrt{5}$ is ruled out by $a>0$.` },
      { label: '[3]', pts: '', stem: R`A linear transformation $f$ moves $\mathrm P(1,1)$ to $\mathrm P'(3,1)$ and $\mathrm Q(1,2)$ to $\mathrm Q'(4,0)$.`,
        parts: [R`Find the representation matrix of $f$.`, R`Find the point $\mathrm S$ that $f$ moves to $\mathrm S'(5,1)$.`],
        answer: [R`(1) $\mathord{A=\begin{pmatrix}2&1\\2&-1\end{pmatrix}}$`, R`(2) $\mathrm S\bigl(\frac{3}{2},2\bigr)$`],
        sol: R`
**(1)** $AM=M'$, so $A=M'M^{-1}$, with $M^{-1}$ on the right:
$$\begin{gathered}M=\begin{pmatrix}1&1\\1&2\end{pmatrix},\quad M'=\begin{pmatrix}3&4\\1&0\end{pmatrix}\\M^{-1}=\begin{pmatrix}2&-1\\-1&1\end{pmatrix}\end{gathered}$$
$$A=M'M^{-1}=\begin{pmatrix}2&1\\2&-1\end{pmatrix}$$
The other order, $M^{-1}M'$, gives $\mathord{\begin{pmatrix}5&8\\-2&-4\end{pmatrix}}$, which does not send $(1,1)$ to $(3,1)$.

**(2)** $\mathrm S$ is the point with $f(\mathrm S)=(5,1)$: undo $f$, don't apply it. $|A|=-2-2=-4$, so
$$\begin{gathered}A^{-1}=\frac{1}{-4}\begin{pmatrix}-1&-1\\-2&2\end{pmatrix}\\A^{-1}\begin{pmatrix}5\\1\end{pmatrix}=\begin{pmatrix}\frac{3}{2}\\2\end{pmatrix}\end{gathered}$$
Check: $A$ sends $\bigl(\frac{3}{2},2\bigr)$ to $(3+2,\,3-2)=(5,1)$. Applying $f$ to $(5,1)$ instead gives $(11,9)$, a different point.` },
    ] },
  ],
  '13': [
    { added: DEC10, focus: 'Each question mirrors Quiz 13 with new numbers.', qs: [
      { label: '[1]', pts: '', stem: R`Square matrices $A$ and $B$ are given by
$$\begin{gathered}A=\begin{pmatrix}-1&1&0\\0&2&2\\0&0&-1\end{pmatrix};\\B=\begin{pmatrix}-3&2&2\\-1&2&2\\2&-3&-2\end{pmatrix}.\end{gathered}$$`,
        parts: [R`Calculate $|A|$.`, R`Calculate the product $AB$.`, R`Calculate $|B|$ by use of (2).`],
        answer: [R`(1) $|A|=2$`, R`(2) $\mathord{AB=\begin{pmatrix}2&0&0\\2&-2&0\\-2&3&2\end{pmatrix}}$`, R`(3) $|B|=-4$`],
        sol: R`
**(1)** $A$ is upper triangular, so $|A|$ is the product of the diagonal: $(-1)\cdot2\cdot(-1)=2$.

**(2)** Row by column. Row 1 of $A$, $(-1,1,0)$, gives $3-1=2$, $-2+2=0$ and $-2+2=0$. Row 2, $(0,2,2)$, gives $-2+4=2$, $4-6=-2$ and $4-4=0$. Row 3, $(0,0,-1)$, gives $-2$, $3$ and $2$:
$$AB=\begin{pmatrix}2&0&0\\2&-2&0\\-2&3&2\end{pmatrix}$$

**(3)** $AB$ is lower triangular: $|AB|=2\cdot(-2)\cdot2=-8$. From $|AB|=|A||B|$:
$$|B|=\frac{|AB|}{|A|}=\frac{-8}{2}=-4$$
Check, along row 1 of $B$: $-3(-4+6)-2(2-4)+2(3-4)=-6+4-2=-4$.` },
      { label: '[2]', pts: '', stem: R`A $2\times2$ matrix is given by $\mathord{A=\begin{pmatrix}3&1\\4&2\end{pmatrix}}$.`,
        parts: [R`Give the inverse matrix of $A$.`, R`Give a matrix equation of the Cayley–Hamilton theorem for $A$.`, R`Calculate $A^5-5A^4+4A^3-11A^2+11A+I$ by use of (2).`],
        answer: [R`(1) $\mathord{A^{-1}=\frac{1}{2}\begin{pmatrix}2&-1\\-4&3\end{pmatrix}}$`, R`(2) $A^2-5A+2I=O$`, R`(3) $\begin{pmatrix}9&2\\8&7\end{pmatrix}$`],
        sol: R`
**(1)** $|A|=3\cdot2-1\cdot4=2$, so
$$A^{-1}=\frac{1}{2}\begin{pmatrix}2&-1\\-4&3\end{pmatrix}=\begin{pmatrix}1&-\frac{1}{2}\\-2&\frac{3}{2}\end{pmatrix}$$

**(2)** $A^2-(a+d)A+(ad-bc)I=O$ with $a+d=5$ and $ad-bc=2$:
$$A^2-5A+2I=O$$
Check: $\mathord{A^2=\begin{pmatrix}13&5\\20&8\end{pmatrix}}$, and $13-15+2=0$, $5-5=0$, $20-20=0$, $8-10+2=0$.

**(3)** Divide by $x^2-5x+2$:
$$\begin{aligned}&x^5-5x^4+4x^3-11x^2+11x+1\\&=(x^2-5x+2)(x^3+2x-1)+2x+3\end{aligned}$$

**(4)** With $A$ for $x$ the bracket is $O$, so the answer is the remainder:
$$2A+3I=\begin{pmatrix}6+3&2\\8&4+3\end{pmatrix}=\begin{pmatrix}9&2\\8&7\end{pmatrix}$$` },
    ] },
    { added: DEC10, focus: 'Targets the usual slips: |2A| for a 3 × 3 (the 2 comes out three times), |A + B| taken as |A| + |B|, the sign of the |A| term in the Cayley–Hamilton equation, and a power put in for x instead of reduced by the equation.', qs: [
      { label: '[1]', pts: '', stem: R`A $3\times3$ matrix is given by $\mathord{A=\begin{pmatrix}2&0&0\\5&-1&0\\3&4&3\end{pmatrix}}$.`,
        parts: [R`Calculate $|A|$.`, R`Calculate $|2A|$.`, R`Calculate $|A^{-1}|$ and $|A^T|$.`, R`Calculate $|A+I|$. Is it equal to $|A|+|I|$?`],
        answer: [R`(1) $|A|=-6$`, R`(2) $|2A|=-48$`, R`(3) $|A^{-1}|=-\frac{1}{6}$, $|A^T|=-6$`, R`(4) $|A+I|=0$; no: $|A|+|I|=-5$`],
        sol: R`
**(1)** $A$ is lower triangular: $|A|=2\cdot(-1)\cdot3=-6$.

**(2)** $2A$ doubles every row, and each of the $3$ rows brings a factor $2$ out of the determinant: $|2A|=2^3|A|=8\cdot(-6)=-48$, not $2\cdot(-6)=-12$.

**(3)** $|A||A^{-1}|=|AA^{-1}|=|I|=1$, so $|A^{-1}|=\frac{1}{|A|}=-\frac{1}{6}$. A transpose has the same determinant: $|A^T|=|A|=-6$.

**(4)** $\mathord{A+I=\begin{pmatrix}3&0&0\\5&0&0\\3&4&4\end{pmatrix}}$ is lower triangular with a $0$ on its diagonal, so $|A+I|=3\cdot0\cdot4=0$. But $|A|+|I|=-6+1=-5$: the determinant of a sum is not the sum of the determinants.` },
      { label: '[2]', pts: '', stem: R`A $2\times2$ matrix is given by $\mathord{A=\begin{pmatrix}2&-1\\3&-2\end{pmatrix}}$.`,
        parts: [R`Give a matrix equation of the Cayley–Hamilton theorem for $A$.`, R`Find $A^{-1}$ by use of (1).`, R`Calculate $A^7-2A^6+3A$.`],
        answer: [R`(1) $A^2-I=O$`, R`(2) $\mathord{A^{-1}=A=\begin{pmatrix}2&-1\\3&-2\end{pmatrix}}$`, R`(3) $\begin{pmatrix}6&-4\\12&-10\end{pmatrix}$`],
        sol: R`
**(1)** $a+d=2-2=0$ and $ad-bc=-4+3=-1$. The equation is $A^2-(a+d)A+(ad-bc)I=O$, so the $|A|$ term comes in with a plus sign and its own sign, $-1$:
$$A^2-0\cdot A+(-1)I=A^2-I=O$$
Writing $A^2+I=O$ is the usual slip.

**(2)** From (1), $AA=I$, so $A$ is its own inverse: $\mathord{A^{-1}=A=\begin{pmatrix}2&-1\\3&-2\end{pmatrix}}$. The formula agrees: $\frac{1}{-1}\begin{pmatrix}-2&1\\-3&2\end{pmatrix}=A$.

**(3)** $A^2=I$, so $A^6=(A^2)^3=I$ and $A^7=A^6A=A$:
$$\begin{aligned}A^7-2A^6+3A&=A-2I+3A\\&=4A-2I\\&=\begin{pmatrix}6&-4\\12&-10\end{pmatrix}\end{aligned}$$` },
    ] },
  ],
  '14': [
    { added: DEC10, focus: 'Each part mirrors Quiz 14 with new numbers.', qs: [
      { label: '', pts: '', stem: R`Calculate the following determinants. Include the calculation process as necessary.`,
        parts: [R`$\begin{vmatrix}3&-1&2\\4&2&-3\\-1&5&1\end{vmatrix}$`,
                R`$\begin{vmatrix}2&0&0&0\\-5&-1&0&0\\3&7&4&0\\1&-2&6&3\end{vmatrix}$`,
                R`$\begin{vmatrix}1&-3&1&1\\-2&-2&-3&-3\\3&3&-1&3\\3&-1&-1&3\end{vmatrix}$`,
                R`$\begin{vmatrix}1-i&2&-i&3+i\\2+i&-1&3&1-2i\\1+i&2i&1&-1+3i\\-2&1+3i&4-i&2i\end{vmatrix}$`,
                R`$\begin{vmatrix}0&0&0&3&0\\1&2&-1&4&5\\0&-1&0&2&0\\2&3&1&-1&0\\0&4&0&6&2\end{vmatrix}$`],
        answer: [R`(1) $96$`, R`(2) $-24$`, R`(3) $16$`, R`(4) $0$`, R`(5) $18$`],
        sol: R`
**(1)** Along row 1, signs $+,-,+$:
$$\begin{aligned}&3\begin{vmatrix}2&-3\\5&1\end{vmatrix}-(-1)\begin{vmatrix}4&-3\\-1&1\end{vmatrix}+2\begin{vmatrix}4&2\\-1&5\end{vmatrix}\\&=3(2+15)+(4-3)+2(20+2)\\&=51+1+44=96\end{aligned}$$

**(2)** Lower triangular: the product of the diagonal, $2\cdot(-1)\cdot4\cdot3=-24$.

**(3)** Row 2 $+\,2\times$ row 1, row 3 $-\,3\times$ row 1, row 4 $-\,3\times$ row 1:
$$\begin{aligned}&\begin{vmatrix}1&-3&1&1\\0&-8&-1&-1\\0&12&-4&0\\0&8&-4&0\end{vmatrix}\\&=\begin{vmatrix}-8&-1&-1\\12&-4&0\\8&-4&0\end{vmatrix}\end{aligned}$$
Column 3 has only the $-1$ in place $(1,3)$, sign $+$:
$$-1\begin{vmatrix}12&-4\\8&-4\end{vmatrix}=-1(-48+32)=16$$

**(4)** Row 3 is $i$ times row 1: $i(1-i)=1+i$, $i\cdot2=2i$, $i(-i)=1$, $i(3+i)=-1+3i$. Row 3 $-\,i\times$ row 1 is a row of zeros, so the determinant is $0$.

**(5)** Row 1 has only the $3$ in place $(1,4)$, sign $-$. Then row 2 of what is left, $(0,-1,0,0)$, has only the $-1$ in place $(2,2)$, sign $+$:
$$\begin{aligned}&-3\begin{vmatrix}1&2&-1&5\\0&-1&0&0\\2&3&1&0\\0&4&0&2\end{vmatrix}\\&=-3\cdot(-1)\begin{vmatrix}1&-1&5\\2&1&0\\0&0&2\end{vmatrix}\end{aligned}$$
Along row 3: $\begin{vmatrix}1&-1&5\\2&1&0\\0&0&2\end{vmatrix}=2\begin{vmatrix}1&-1\\2&1\end{vmatrix}=2\cdot3=6$, so the determinant is $3\cdot6=18$.` },
    ] },
    { added: DEC10, focus: 'Targets the usual slips: the checkerboard sign of a cofactor, a reversed triangle taken as a triangle, factors taken out of rows, and what each row operation does to a determinant.', qs: [
      { label: '[1]', pts: '', stem: R`Calculate the following determinants.`,
        parts: [R`$\begin{vmatrix}2&-3&1\\1&0&4\\-2&0&3\end{vmatrix}$ (expand along column 2)`,
                R`$\begin{vmatrix}0&0&3\\0&-2&5\\4&1&7\end{vmatrix}$`,
                R`$\begin{vmatrix}6&-3&9\\2&5&1\\-4&2&4\end{vmatrix}$`,
                R`$\begin{vmatrix}0&-2&-3&-3\\1&0&1&1\\-1&1&1&-1\\-1&-3&3&-1\end{vmatrix}$`],
        answer: [R`(1) $33$`, R`(2) $24$`, R`(3) $360$`, R`(4) $30$`],
        sol: R`
**(1)** Column 2 has only the $-3$, in place $(1,2)$. Its sign is $(-1)^{1+2}=-1$:
$$-(-3)\begin{vmatrix}1&4\\-2&3\end{vmatrix}=3(3+8)=33$$
Without the checkerboard sign you get $-33$.

**(2)** The zeros are above the other diagonal, so this is not a triangular matrix, and the answer is not $0\cdot(-2)\cdot7$. Along row 1, only the $3$ in place $(1,3)$ is left, sign $+$:
$$3\begin{vmatrix}0&-2\\4&1\end{vmatrix}=3(0+8)=24$$

**(3)** Take $3$ out of row 1 and $2$ out of row 3: each factor of a row comes out once.
$$\begin{aligned}&6\begin{vmatrix}2&-1&3\\2&5&1\\-2&1&2\end{vmatrix}\\&=6\bigl(2(10-1)+(4+2)+3(2+10)\bigr)\\&=6\cdot60=360\end{aligned}$$

**(4)** Swap rows 1 and 2 to get a $1$ in the corner: a swap changes the sign. Then row 3 $+$ row 1 and row 4 $+$ row 1:
$$\begin{aligned}&-\begin{vmatrix}1&0&1&1\\0&-2&-3&-3\\0&1&2&0\\0&-3&4&0\end{vmatrix}\\&=-\begin{vmatrix}-2&-3&-3\\1&2&0\\-3&4&0\end{vmatrix}\end{aligned}$$
Column 3 has only the $-3$ in place $(1,3)$, sign $+$:
$$-\Bigl(-3\begin{vmatrix}1&2\\-3&4\end{vmatrix}\Bigr)=-(-3\cdot10)=30$$` },
      { label: '[2]', pts: '', stem: R`A $3\times3$ matrix $A$ has $|A|=5$. Find the determinant of the matrix made from $A$ by`,
        parts: [R`swapping rows 1 and 2;`, R`multiplying row 1 by $2$;`, R`adding $3$ times row 1 to row 2;`, R`multiplying every entry by $3$, that is $|3A|$.`],
        answer: [R`(1) $-5$`, R`(2) $10$`, R`(3) $5$`, R`(4) $135$`],
        sol: R`
**(1)** A swap of two rows changes the sign: $-5$.

**(2)** One row times $2$ multiplies the determinant by $2$: $10$.

**(3)** Adding a multiple of one row to another changes nothing: $5$.

**(4)** All $3$ rows are multiplied by $3$: $|3A|=3^3\cdot5=135$, not $15$.` },
    ] },
  ],
  '15': [
    { added: DEC14, focus: 'Each question mirrors Quiz 15 with new numbers.', qs: [
      { label: '[1]', pts: '', stem: R`Calculate the following determinant by cofactor expansion.
$$\begin{vmatrix}-2&-2&2&3\\3&2&2&-2\\0&-2&0&-2\\2&-2&3&1\end{vmatrix}$$`,
        parts: [],
        answer: [R`$-90$`],
        sol: R`
**(1)** Expand along row 3, $(0,-2,0,-2)$: only two terms are left, in places $(3,2)$ and $(3,4)$, both with sign $-$:
$$\begin{aligned}&-(-2)\begin{vmatrix}-2&2&3\\3&2&-2\\2&3&1\end{vmatrix}\\&\quad-(-2)\begin{vmatrix}-2&-2&2\\3&2&2\\2&-2&3\end{vmatrix}\end{aligned}$$

**(2)** The two minors, along row 1:
$$\begin{aligned}&-2(2+6)-2(3+4)+3(9-4)\\&\qquad=-15\\[4pt]&-2(6+4)+2(9-4)+2(-6-4)\\&\qquad=-30\end{aligned}$$

**(3)** So the determinant is $2\cdot(-15)+2\cdot(-30)=-30-60=-90$.` },
      { label: '[2]', pts: '', stem: R`Calculate the following determinants. Include the calculation process as necessary.`,
        parts: [R`$\begin{vmatrix}5&2&0&0&0\\3&1&0&0&0\\4&-2&2&0&0\\1&6&-3&3&1\\-2&5&7&4&2\end{vmatrix}$`,
                R`$\begin{vmatrix}4&4&1&5\\1&-1&-1&3\\3&3&5&2\\3&5&-1&5\end{vmatrix}$`],
        answer: [R`(1) $-4$`, R`(2) $-60$`],
        sol: R`
**(1)** Everything above the blocks on the diagonal is $0$: block lower triangular, with the blocks $\begin{pmatrix}5&2\\3&1\end{pmatrix}$, $(2)$ and $\begin{pmatrix}3&1\\4&2\end{pmatrix}$ on the diagonal:
$$\begin{aligned}&\begin{vmatrix}5&2\\3&1\end{vmatrix}\cdot2\cdot\begin{vmatrix}3&1\\4&2\end{vmatrix}\\&=(5-6)\cdot2\cdot(6-4)=-4\end{aligned}$$

**(2)** Row 2 starts with $1$: row 1 $-\,4\times$ row 2, row 3 $-\,3\times$ row 2, row 4 $-\,3\times$ row 2:
$$\begin{vmatrix}0&8&5&-7\\1&-1&-1&3\\0&6&8&-7\\0&8&2&-4\end{vmatrix}$$

**(3)** Column 1 has only the $1$ in place $(2,1)$, sign $-$. Along row 1 of the $3\times3$ that is left:
$$\begin{aligned}&-\begin{vmatrix}8&5&-7\\6&8&-7\\8&2&-4\end{vmatrix}\\&=-\bigl(8(-32+14)-5(-24+56)\\&\qquad-7(12-64)\bigr)\\&=-(-144-160+364)=-60\end{aligned}$$` },
      { label: '[3]', pts: '', stem: R`Calculate the following determinant. Switch rows and columns first.
$$\begin{vmatrix}1&-2&1&-1&2&0\\2&3&0&3&0&1\\-1&1&2&1&-1&2\\2&-1&1&2&1&-1\\1&0&3&0&3&2\\0&2&-1&1&-2&1\end{vmatrix}$$`,
        parts: [],
        answer: [R`$-9$`],
        sol: R`
**(1)** Swap rows 1 and 3, then columns 1 and 3: the two sign changes cancel. The matrix becomes
$$\begin{aligned}&\begin{vmatrix}2&1&-1&1&-1&2\\0&3&2&3&0&1\\1&-2&1&-1&2&0\\1&-1&2&2&1&-1\\3&0&1&0&3&2\\-1&2&0&1&-2&1\end{vmatrix}\\&=\begin{vmatrix}A&B\\B&A\end{vmatrix}\end{aligned}$$
with
$$\begin{gathered}A=\begin{pmatrix}2&1&-1\\0&3&2\\1&-2&1\end{pmatrix}\\B=\begin{pmatrix}1&-1&2\\3&0&1\\-1&2&0\end{pmatrix}\end{gathered}$$

**(2)** Add rows 4–6 to rows 1–3, then subtract columns 1–3 from columns 4–6: the determinant is $|A+B|\,|A-B|$.

**(3)** $\mathord{A+B=\begin{pmatrix}3&0&1\\3&3&3\\0&0&1\end{pmatrix}}$: its row 3 has only the $1$ in place $(3,3)$, so $|A+B|=\begin{vmatrix}3&0\\3&3\end{vmatrix}=9$.

**(4)** $\mathord{A-B=\begin{pmatrix}1&2&-3\\-3&3&1\\2&-4&1\end{pmatrix}}$: $|A-B|=1(3+4)-2(-3-2)-3(12-6)=7+10-18=-1$.

**(5)** The determinant is $9\cdot(-1)=-9$.` },
    ] },
    { added: DEC14, focus: 'Targets the usual slips: the checkerboard sign along a column, a block triangular matrix taken as triangular, (A B; B A) taken as |A|² − |B|², and what switching rows and columns does to the sign.', qs: [
      { label: '[1]', pts: '', stem: R`Calculate the following determinants.`,
        parts: [R`$\begin{vmatrix}-2&3&-2&-2\\-2&0&-1&-1\\4&0&3&4\\1&3&3&-1\end{vmatrix}$ (expand along column 2)`,
                R`$\begin{vmatrix}2&3&1&4\\1&4&-2&5\\0&0&3&-1\\0&0&2&1\end{vmatrix}$`,
                R`$\begin{vmatrix}1&2&0&1\\3&4&1&1\\0&1&1&2\\1&1&3&4\end{vmatrix}$`],
        answer: [R`(1) $-45$`, R`(2) $25$`, R`(3) $-7$`],
        sol: R`
**(1)** Column 2 is $(3,0,0,3)$. The $3$ in place $(1,2)$ has sign $(-1)^{1+2}=-1$, and the $3$ in place $(4,2)$ has sign $(-1)^{4+2}=+1$:
$$\begin{aligned}&-3\begin{vmatrix}-2&-1&-1\\4&3&4\\1&3&-1\end{vmatrix}+3\begin{vmatrix}-2&-2&-2\\-2&-1&-1\\4&3&4\end{vmatrix}\\&=-3\cdot13+3\cdot(-2)=-45\end{aligned}$$
With every sign $+$ you get $39-6=33$.

**(2)** The $1$ in place $(2,1)$ is below the diagonal, so the matrix isn't triangular, and $2\cdot4\cdot3\cdot1=24$ is not its determinant. The zeros fill the lower left $2\times2$ block: it is block upper triangular.
$$\begin{vmatrix}2&3\\1&4\end{vmatrix}\cdot\begin{vmatrix}3&-1\\2&1\end{vmatrix}=(8-3)(3+2)=25$$

**(3)** It is $\begin{vmatrix}A&B\\B&A\end{vmatrix}$ with $\mathord{A=\begin{pmatrix}1&2\\3&4\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}0&1\\1&1\end{pmatrix}}$, so its determinant is $|A+B|\,|A-B|$:
$$\begin{vmatrix}1&3\\4&5\end{vmatrix}\cdot\begin{vmatrix}1&1\\2&3\end{vmatrix}=(5-12)(3-2)=-7$$
Not $|A|^2-|B|^2=4-1=3$: blocks don't multiply like numbers.` },
      { label: '[2]', pts: '', stem: R`A $6\times6$ matrix $A$ has $|A|=7$. Find the determinant of the matrix made from $A$ by`,
        parts: [R`swapping rows 2 and 5;`, R`swapping rows 2 and 5, then columns 2 and 5;`, R`swapping rows 1 and 2, and rows 3 and 4;`, R`moving row 6 to the top, the other rows moving down one place.`],
        answer: [R`(1) $-7$`, R`(2) $7$`, R`(3) $7$`, R`(4) $-7$`],
        sol: R`
**(1)** One swap of two rows changes the sign: $-7$.

**(2)** The row swap changes the sign and the column swap changes it back: $7$.

**(3)** Two swaps change the sign twice: $7$.

**(4)** Row 6 reaches the top by swapping with rows 5, 4, 3, 2 and 1 in turn: five swaps, so $(-1)^5\cdot7=-7$.` },
    ] },
  ],
  '16': [
    { added: DEC17, focus: 'Each question mirrors Quiz 16 with new numbers.', qs: [
      { label: '[1]', pts: '', stem: R`$A$ and $B$ are $3\times3$ matrices with $|A|=2$ and $|B|=-5$. Calculate the following determinants.`,
        parts: [R`$|3A|$`, R`$|-A^2B|$`, R`$|\sqrt{3}A^TB^{-1}|$`],
        answer: [R`(1) $54$`, R`(2) $20$`, R`(3) $-\frac{6\sqrt{3}}{5}$`],
        sol: R`
**(1)** A factor $3$ comes out of each of the $3$ rows:
$$|3A|=3^3|A|=27\cdot2=54$$

**(2)** The $-1$ comes out of each of the $3$ rows, and the determinant of a product is the product of the determinants:
$$\begin{aligned}|-A^2B|&=(-1)^3\,|A|^2\,|B|\\&=-1\cdot4\cdot(-5)=20\end{aligned}$$

**(3)** $\sqrt{3}$ comes out of each row, $|A^T|=|A|$ and $|B^{-1}|=\frac{1}{|B|}$:
$$\begin{aligned}|\sqrt{3}A^TB^{-1}|&=(\sqrt{3})^3\,|A|\,\frac{1}{|B|}\\&=3\sqrt{3}\cdot2\cdot\left(-\frac{1}{5}\right)\\&=-\frac{6\sqrt{3}}{5}\end{aligned}$$` },
      { label: '[2]', pts: '', stem: R`An $n$th-order determinant is given by
$$|A|=\begin{vmatrix}x&3&4&\cdots&n&1\\2&x&4&\cdots&n&1\\2&3&x&\cdots&n&1\\\vdots&\vdots&\vdots&\ddots&\vdots&\vdots\\2&3&4&\cdots&x&1\\2&3&4&\cdots&n&1\end{vmatrix}$$
Switch its 1st and $n$th columns, then subtract row 1 from every other row, and give a formula for $|A|$.`,
        parts: [],
        answer: [R`$|A|=(x-2)(x-3)\cdots(x-n)$`],
        sol: R`
**(1)** After the switch, $|A|$ is $-1$ times
$$\begin{vmatrix}1&3&4&\cdots&n&x\\1&x&4&\cdots&n&2\\1&3&x&\cdots&n&2\\\vdots&\vdots&\vdots&\ddots&\vdots&\vdots\\1&3&4&\cdots&x&2\\1&3&4&\cdots&n&2\end{vmatrix}$$

**(2)** Subtracting row 1 from the others doesn't change the determinant. Row $k$ (for $k=2,\dots,n-1$) keeps $x-(k+1)$ in column $k$ and $2-x$ in column $n$, and the last row keeps only $2-x$:
$$\begin{vmatrix}1&3&4&\cdots&n&x\\0&x-3&0&\cdots&0&2-x\\0&0&x-4&\cdots&0&2-x\\\vdots&\vdots&\vdots&\ddots&\vdots&\vdots\\0&0&0&\cdots&x-n&2-x\\0&0&0&\cdots&0&2-x\end{vmatrix}$$

**(3)** It is upper triangular. With the $-1$ of the switch:
$$\begin{aligned}|A|&=-(x-3)\cdots(x-n)\,(2-x)\\&=(x-2)(x-3)\cdots(x-n)\end{aligned}$$
For $n=2$ it is $x-2$, and for $n=3$ it is $(x-2)(x-3)$.` },
      { label: '[3]', pts: '', stem: R`Use the sweeping-out method to solve the system below; if its roots are indeterminate, give them with a parameter.
$$\begin{cases}2x+y-z=-1\\x-y+2z=-1\\-x+3y+z=8\end{cases}$$`,
        parts: [],
        answer: [R`$x=-1$, $y=2$, $z=1$ (one set of roots)`],
        sol: R`
**(1)** The augmented matrix, with rows 1 and 2 switched so that the first pivot is $1$:
$$\left(\begin{array}{ccc|c}1&-1&2&-1\\2&1&-1&-1\\-1&3&1&8\end{array}\right)$$

**(2)** $R_2-2R_1$ and $R_3+R_1$:
$$\left(\begin{array}{ccc|c}1&-1&2&-1\\0&3&-5&1\\0&2&3&7\end{array}\right)$$

**(3)** $R_2-R_3$ gives a pivot $1$ without fractions; then $R_1+R_2$ and $R_3-2R_2$:
$$\left(\begin{array}{ccc|c}1&0&-6&-7\\0&1&-8&-6\\0&0&19&19\end{array}\right)$$

**(4)** Divide row 3 by $19$, then $R_1+6R_3$ and $R_2+8R_3$:
$$\left(\begin{array}{ccc|c}1&0&0&-1\\0&1&0&2\\0&0&1&1\end{array}\right)$$

**(5)** Both ranks are $3$: one set of roots, $x=-1$, $y=2$, $z=1$. Check: $-2+2-1=-1$, $-1-2+2=-1$ and $1+6+1=8$.` },
    ] },
    { added: DEC17, focus: 'Targets the usual slips: |kA| taken as k|A| instead of kⁿ|A|, the determinant of an inverse taken as −|A| instead of 1/|A|, a transpose given a minus sign, the sign of a column switch, and systems whose roots are indeterminate or don’t exist.', qs: [
      { label: '[1]', pts: '', stem: R`$A$ and $B$ are $3\times3$ matrices with $|A|=4$ and $|B|=-2$. Calculate the following determinants.`,
        parts: [R`$|-2A|$`, R`$|A^{-1}B|$`, R`$|B^TB|$`, R`$|A+A|$`],
        answer: [R`(1) $-32$`, R`(2) $-\frac{1}{2}$`, R`(3) $4$`, R`(4) $32$`],
        sol: R`
**(1)** $-2$ comes out of each of the $3$ rows: $(-2)^3\cdot4=-32$, not $-2\cdot4=-8$.

**(2)** $|A^{-1}|=\frac{1}{|A|}=\frac{1}{4}$, so $|A^{-1}B|=\frac{1}{4}\cdot(-2)=-\frac{1}{2}$. The determinant of an inverse is the reciprocal, not the negative: not $-4\cdot(-2)=8$.

**(3)** $|B^T|=|B|$, so $|B^TB|=(-2)^2=4$. A transpose doesn't change the sign.

**(4)** $A+A=2A$, so $|A+A|=2^3\cdot4=32$, not $|A|+|A|=8$.` },
      { label: '[2]', pts: '', stem: R`Calculate the determinant below by switching columns 1 and 5, then subtracting row 1 from every other row.
$$\begin{vmatrix}0&3&4&5&1\\2&0&4&5&1\\2&3&0&5&1\\2&3&4&0&1\\2&3&4&5&1\end{vmatrix}$$`,
        parts: [],
        answer: [R`$120$`],
        sol: R`
**(1)** Switching columns 1 and 5 changes the sign; subtracting row 1 from the others changes nothing:
$$-\begin{vmatrix}1&3&4&5&0\\0&-3&0&0&2\\0&0&-4&0&2\\0&0&0&-5&2\\0&0&0&0&2\end{vmatrix}$$

**(2)** It is upper triangular, with $1\cdot(-3)\cdot(-4)\cdot(-5)\cdot2=-120$ on its diagonal, so the determinant is $-(-120)=120$. Forgetting the sign of the switch gives $-120$.

**(3)** It is 16-A's $[2]$ with $n=5$ and $x=0$: $(0-2)(0-3)(0-4)(0-5)=120$.` },
      { label: '[3]', pts: '', stem: R`Solve each system by the sweeping-out method, with a parameter if its roots are indeterminate.`,
        parts: [R`$\begin{cases}x+2y-z=1\\2x+5y+z=5\\x+3y+2z=4\end{cases}$`, R`$\begin{cases}x+2y-z=1\\2x+5y+z=5\\x+3y+2z=5\end{cases}$`],
        answer: [R`(1) $x=-5+7t$, $y=3-3t$, $z=t$ ($t$ any number)`, R`(2) no roots`],
        sol: R`
**(1)** $R_2-2R_1$ and $R_3-R_1$, then $R_3-R_2$:
$$\left(\begin{array}{ccc|c}1&2&-1&1\\0&1&3&3\\0&0&0&0\end{array}\right)$$
Both ranks are $2$, fewer than the $3$ unknowns, so the roots are indeterminate. $R_1-2R_2$ gives the row $(1,0,-7\mid-5)$. With $z=t$: $y=3-3t$ and $x=-5+7t$, one set of roots for every number $t$.

**(2)** The same steps leave the last row $(0,0,0\mid1)$, which says $0=1$:
$$\left(\begin{array}{ccc|c}1&2&-1&1\\0&1&3&3\\0&0&0&1\end{array}\right)$$
$\operatorname{rank}A=2<\operatorname{rank}(A\mid\mathbf b)=3$: there are no roots.` },
    ] },
  ],
  '17': [
    { added: DEC21, focus: 'Each question mirrors Quiz 17 with new numbers.', qs: [
      { label: '[1]', pts: '', stem: R`Use Cramer's rule to solve the system below.
$$\begin{cases}-x-2y+2z=8\\2x+2y+z=3\\-3x-2y-3z=-11\end{cases}$$`,
        parts: [],
        answer: [R`$x=2$, $y=-2$, $z=3$`],
        sol: R`
**(1)** The determinant of the coefficients, along row 1:
$$\begin{aligned}|A|&=\begin{vmatrix}-1&-2&2\\2&2&1\\-3&-2&-3\end{vmatrix}\\&=-1(-6+2)+2(-6+3)\\&\quad+2(-4+6)\\&=4-6+4=2\end{aligned}$$
It isn't $0$, so Cramer's rule applies.

**(2)** Put the right-hand sides $(8,3,-11)$ in place of column 1, column 2 and column 3 in turn:
$$\begin{aligned}|A_1|&=\begin{vmatrix}8&-2&2\\3&2&1\\-11&-2&-3\end{vmatrix}\\&=8(-6+2)+2(-9+11)\\&\quad+2(-6+22)\\&=-32+4+32=4\end{aligned}$$
$$\begin{aligned}|A_2|&=\begin{vmatrix}-1&8&2\\2&3&1\\-3&-11&-3\end{vmatrix}\\&=-1(-9+11)-8(-6+3)\\&\quad+2(-22+9)\\&=-2+24-26=-4\end{aligned}$$
$$\begin{aligned}|A_3|&=\begin{vmatrix}-1&-2&8\\2&2&3\\-3&-2&-11\end{vmatrix}\\&=-1(-22+6)+2(-22+9)\\&\quad+8(-4+6)\\&=16-26+16=6\end{aligned}$$

**(3)** Divide each by $|A|=2$:
$$\begin{aligned}x&=\frac{4}{2}=2\\y&=\frac{-4}{2}=-2\\z&=\frac{6}{2}=3\end{aligned}$$
Check: $-2+4+6=8$, $4-4+3=3$ and $-6+4-9=-11$.` },
      { label: '[2]', pts: '', stem: R`Calculate the inverse of $\mathord{A=\begin{pmatrix}2&0&-1\\-3&-1&1\\3&1&-2\end{pmatrix}}$ from its cofactors.`,
        parts: [],
        answer: [R`$\mathord{A^{-1}=\frac{1}{2}\begin{pmatrix}1&-1&-1\\-3&-1&1\\0&-2&-2\end{pmatrix}}$, that is $\mathord{A^{-1}=\begin{pmatrix}\frac{1}{2}&-\frac{1}{2}&-\frac{1}{2}\\-\frac{3}{2}&-\frac{1}{2}&\frac{1}{2}\\0&-1&-1\end{pmatrix}}$`],
        sol: R`
**(1)** The nine cofactors $\tilde a_{ij}=(-1)^{i+j}\times$ the minor. Row 1: $\tilde a_{11}=2-1=1$, $\tilde a_{12}=-(6-3)=-3$, $\tilde a_{13}=-3+3=0$. Row 2: $\tilde a_{21}=-(0+1)=-1$, $\tilde a_{22}=-4+3=-1$, $\tilde a_{23}=-(2-0)=-2$. Row 3: $\tilde a_{31}=0-1=-1$, $\tilde a_{32}=-(2-3)=1$, $\tilde a_{33}=-2-0=-2$.

**(2)** Row 1 of $A$ times its own cofactors: $|A|=2\cdot1+0\cdot(-3)+(-1)\cdot0=2$. Transpose the matrix of cofactors (row $i$ becomes column $i$) and divide by $|A|$:
$$\begin{aligned}A^{-1}&=\frac{1}{2}\begin{pmatrix}1&-1&-1\\-3&-1&1\\0&-2&-2\end{pmatrix}\\&=\begin{pmatrix}\frac{1}{2}&-\frac{1}{2}&-\frac{1}{2}\\-\frac{3}{2}&-\frac{1}{2}&\frac{1}{2}\\0&-1&-1\end{pmatrix}\end{aligned}$$

**(3)** Check: row 1 of $A$ times column 1 of $A^{-1}$ is $1+0+0=1$, and row 2 times column 1 is $-\frac{3}{2}+\frac{3}{2}+0=0$.` },
      { label: '[3]', pts: '', stem: R`A $4\times4$ symmetric matrix
$$A=\begin{pmatrix}1&1&-1&2\\1&2&-3&1\\-1&-3&6&2\\2&1&2&10\end{pmatrix}$$
has the factorization $A=LU$ with
$$\begin{gathered}L=\begin{pmatrix}1&0&0&0\\1&1&0&0\\-1&-2&1&0\\2&-1&2&1\end{pmatrix}\\[4pt]U=\begin{pmatrix}1&1&-1&2\\0&1&-2&-1\\0&0&1&2\\0&0&0&1\end{pmatrix}\end{gathered}$$`,
        parts: [R`Find $|A|$.`,
          R`Find $A^{-1}$ from the inverses
$$\begin{gathered}L^{-1}=\begin{pmatrix}1&0&0&0\\-1&1&0&0\\-1&2&1&0\\-1&-3&-2&1\end{pmatrix}\\[4pt]U^{-1}=\begin{pmatrix}1&-1&-1&-1\\0&1&2&-3\\0&0&1&-2\\0&0&0&1\end{pmatrix}\end{gathered}$$`],
        answer: [R`(1) $|A|=1$`, R`(2) $\mathord{A^{-1}=U^{-1}L^{-1}=\begin{pmatrix}4&0&1&-1\\0&14&8&-3\\1&8&5&-2\\-1&-3&-2&1\end{pmatrix}}$`],
        sol: R`
**(1)** $|A|=|L|\,|U|$, and each is triangular, so it is the product of its diagonal: $|A|=1\cdot1=1$.

**(2)** $A=LU$, so $A^{-1}=U^{-1}L^{-1}$, in the reverse order.

**(3)** Each entry is a row of $U^{-1}$ times a column of $L^{-1}$. Row by row:
$$\begin{aligned}&1+1+1+1,\ -1-2+3,\ -1+2,\ -1\\&-1-2+3,\ 1+4+9,\ 2+6,\ -3\\&-1+2,\ 2+6,\ 1+4,\ -2\\&-1,\ -3,\ -2,\ 1\end{aligned}$$
so
$$A^{-1}=\begin{pmatrix}4&0&1&-1\\0&14&8&-3\\1&8&5&-2\\-1&-3&-2&1\end{pmatrix}$$
Check: row 1 of $A$ times column 1 of $A^{-1}$ is $4+0-1-2=1$, and times column 2 is $0+14-8-6=0$. It is symmetric, like $A$.` },
    ] },
    { added: DEC21, focus: 'Targets the usual slips: Cramer’s rule upside down or with a row replaced instead of a column, a matrix of cofactors that isn’t transposed or isn’t divided by |A|, |A| taken as 1 because L has 1s on its diagonal, L⁻¹ taken as L with its signs flipped, and A⁻¹ taken as L⁻¹U⁻¹.', qs: [
      { label: '[1]', pts: '', stem: R`Use Cramer's rule to solve the system below.
$$\begin{cases}2x-3y-4z=5\\3x-y-2z=6\\2x+y+z=2\end{cases}$$`,
        parts: [],
        answer: [R`$x=1$, $y=3$, $z=-3$`],
        sol: R`
**(1)** Along row 1:
$$\begin{aligned}|A|&=\begin{vmatrix}2&-3&-4\\3&-1&-2\\2&1&1\end{vmatrix}\\&=2(-1+2)+3(3+4)\\&\quad-4(3+2)\\&=2+21-20=3\end{aligned}$$

**(2)** The right-hand sides $(5,6,2)$ replace a **column** each time, not a row:
$$\begin{aligned}|A_1|&=\begin{vmatrix}5&-3&-4\\6&-1&-2\\2&1&1\end{vmatrix}\\&=5(-1+2)+3(6+4)\\&\quad-4(6+2)\\&=5+30-32=3\end{aligned}$$
$$\begin{aligned}|A_2|&=\begin{vmatrix}2&5&-4\\3&6&-2\\2&2&1\end{vmatrix}\\&=2(6+4)-5(3+4)\\&\quad-4(6-12)\\&=20-35+24=9\end{aligned}$$
$$\begin{aligned}|A_3|&=\begin{vmatrix}2&-3&5\\3&-1&6\\2&1&2\end{vmatrix}\\&=2(-2-6)+3(6-12)\\&\quad+5(3+2)\\&=-16-18+25=-9\end{aligned}$$
Putting $(5,6,2)$ in row 1 instead gives $5-42+10=-27$, and $x=-9$, which doesn't solve the first equation.

**(3)** Each root is $|A_k|$ over $|A|$, with $|A_k|$ on top:
$$\begin{aligned}x&=\frac{3}{3}=1\\y&=\frac{9}{3}=3\\z&=\frac{-9}{3}=-3\end{aligned}$$
Upside down, $\frac{|A|}{|A_k|}$ gives $1$, $\frac{1}{3}$ and $-\frac{1}{3}$: right for $x$ only by chance. Check: $2-9+12=5$, $3-3+6=6$ and $2+3-3=2$.` },
      { label: '[2]', pts: '', stem: R`Find $A^{-1}$ by the transposed matrix of cofactors, for $\mathord{A=\begin{pmatrix}1&0&-3\\-2&2&-1\\0&-1&2\end{pmatrix}}$.`,
        parts: [],
        answer: [R`$\mathord{A^{-1}=-\frac{1}{3}\begin{pmatrix}3&3&6\\4&2&7\\2&1&2\end{pmatrix}}$, that is $\mathord{A^{-1}=\begin{pmatrix}-1&-1&-2\\-\frac{4}{3}&-\frac{2}{3}&-\frac{7}{3}\\-\frac{2}{3}&-\frac{1}{3}&-\frac{2}{3}\end{pmatrix}}$`],
        sol: R`
**(1)** The cofactors, each with its sign $(-1)^{i+j}$. Row 1: $\tilde a_{11}=4-1=3$, $\tilde a_{12}=-(-4-0)=4$, $\tilde a_{13}=2-0=2$. Row 2: $\tilde a_{21}=-(0-3)=3$, $\tilde a_{22}=2-0=2$, $\tilde a_{23}=-(-1-0)=1$. Row 3: $\tilde a_{31}=0+6=6$, $\tilde a_{32}=-(-1-6)=7$, $\tilde a_{33}=2-0=2$.
$$\tilde A=\begin{pmatrix}3&4&2\\3&2&1\\6&7&2\end{pmatrix}$$

**(2)** $|A|=1\cdot3+0\cdot4+(-3)\cdot2=3-6=-3$, so the inverse is $\tilde A^T$ divided by $-3$; the sign comes with it:
$$\begin{aligned}A^{-1}&=-\frac{1}{3}\begin{pmatrix}3&3&6\\4&2&7\\2&1&2\end{pmatrix}\\&=\begin{pmatrix}-1&-1&-2\\-\frac{4}{3}&-\frac{2}{3}&-\frac{7}{3}\\-\frac{2}{3}&-\frac{1}{3}&-\frac{2}{3}\end{pmatrix}\end{aligned}$$
Without the transpose, $-\frac{1}{3}\tilde A$ has $-\frac{4}{3}$ where $A^{-1}$ has $-1$ in row 1; without the division, $\tilde A^T$ is $-3$ times the answer.

**(3)** Check: row 1 of $A$ times column 1 of $A^{-1}$ is $-1+0+2=1$.` },
      { label: '[3]', pts: '', stem: R`A $3\times3$ matrix $\mathord{A=\begin{pmatrix}3&2&-3\\-6&-3&6\\6&5&-8\end{pmatrix}}$ has the factorization $A=LU$ with
$$\begin{gathered}L=\begin{pmatrix}1&0&0\\-2&1&0\\2&1&1\end{pmatrix}\\[4pt]U=\begin{pmatrix}3&2&-3\\0&1&0\\0&0&-2\end{pmatrix}\end{gathered}$$`,
        parts: [R`Find $|A|$.`,
          R`Find $A^{-1}$ from the inverses
$$\begin{gathered}L^{-1}=\begin{pmatrix}1&0&0\\2&1&0\\-4&-1&1\end{pmatrix}\\[4pt]U^{-1}=\begin{pmatrix}\frac{1}{3}&-\frac{2}{3}&-\frac{1}{2}\\0&1&0\\0&0&-\frac{1}{2}\end{pmatrix}\end{gathered}$$`],
        answer: [R`(1) $|A|=-6$`, R`(2) $\mathord{A^{-1}=U^{-1}L^{-1}=\begin{pmatrix}1&-\frac{1}{6}&-\frac{1}{2}\\2&1&0\\2&\frac{1}{2}&-\frac{1}{2}\end{pmatrix}}$`],
        sol: R`
**(1)** $|L|=1$, but $|U|$ is the product of its diagonal, the pivots: $|A|=|L|\,|U|=1\cdot(3\cdot1\cdot(-2))=-6$, not $1$.

**(2)** $L^{-1}$ isn't $L$ with its signs below the diagonal flipped: its $(3,1)$ entry is $\ell_{21}\ell_{32}-\ell_{31}=(-2)\cdot1-2=-4$, not $-2$. Use the inverses given, in the reverse order: $A^{-1}=U^{-1}L^{-1}$.

**(3)** Row by column:
$$\begin{aligned}A^{-1}&=\begin{pmatrix}\frac{1}{3}-\frac{4}{3}+2&-\frac{2}{3}+\frac{1}{2}&-\frac{1}{2}\\2&1&0\\2&\frac{1}{2}&-\frac{1}{2}\end{pmatrix}\\&=\begin{pmatrix}1&-\frac{1}{6}&-\frac{1}{2}\\2&1&0\\2&\frac{1}{2}&-\frac{1}{2}\end{pmatrix}\end{aligned}$$
The other order, $L^{-1}U^{-1}$, is a different matrix and isn't $A^{-1}$. Check: row 1 of $A$ times column 1 of $A^{-1}$ is $3+4-6=1$.` },
    ] },
  ],
};
