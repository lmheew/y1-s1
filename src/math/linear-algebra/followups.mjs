// Follow-up quizzes for the Linear Algebra page: A uses the same skills as the in-class quiz with new numbers, and B
// targets the usual slips. Like the in-class sheets, they number their questions [1], [2] … and print no points.
// Every answer is checked in verify.py (this folder).
const R = String.raw;
const NOV29 = '2026-11-29';
const DEC8 = '2026-12-08';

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
$$\begin{aligned}-A+5B&=\begin{pmatrix}-3+5&1+10&-2-10\\0-15&-4+0&1+5\end{pmatrix}\\[4pt]&=\begin{pmatrix}2&11&-12\\-15&-4&6\end{pmatrix}\end{aligned}$$` },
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
$$\begin{gathered}A=\begin{pmatrix}2&3\\1&4\end{pmatrix},\qquad B=\begin{pmatrix}2+i&-1\\3i&4\\0&1-i\end{pmatrix},\\[4pt]C=\frac{1}{a}\begin{pmatrix}3&4\\b&-3\end{pmatrix}\end{gathered}$$`,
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
$$A^{-1}=\frac{1}{3}\begin{pmatrix}1&1\\-1&2\end{pmatrix},\qquad A^{-1}\begin{pmatrix}4\\5\end{pmatrix}=\begin{pmatrix}3\\2\end{pmatrix}$$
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
$$M=\begin{pmatrix}1&1\\1&2\end{pmatrix},\quad M^{-1}=\begin{pmatrix}2&-1\\-1&1\end{pmatrix},\quad M'=\begin{pmatrix}3&4\\1&0\end{pmatrix}$$
$$A=M'M^{-1}=\begin{pmatrix}2&1\\2&-1\end{pmatrix}$$
The other order, $M^{-1}M'$, gives $\mathord{\begin{pmatrix}5&8\\-2&-4\end{pmatrix}}$, which does not send $(1,1)$ to $(3,1)$.

**(2)** $\mathrm S$ is the point with $f(\mathrm S)=(5,1)$: undo $f$, don't apply it. $|A|=-2-2=-4$, so
$$A^{-1}=\frac{1}{-4}\begin{pmatrix}-1&-1\\-2&2\end{pmatrix},\qquad A^{-1}\begin{pmatrix}5\\1\end{pmatrix}=\begin{pmatrix}\frac{3}{2}\\2\end{pmatrix}$$
Check: $A$ sends $\bigl(\frac{3}{2},2\bigr)$ to $(3+2,\,3-2)=(5,1)$. Applying $f$ to $(5,1)$ instead gives $(11,9)$, a different point.` },
    ] },
  ],
};
