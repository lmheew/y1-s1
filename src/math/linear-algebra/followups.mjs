// Follow-up quizzes for the Linear Algebra page: A uses the same skills as the in-class quiz with new numbers, and B
// targets the usual slips. Like the in-class sheets, they number their questions [1], [2] … and print no points.
// Every answer is checked in verify.py (this folder).
const R = String.raw;
const NOV29 = '2026-11-29';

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
};
