// The Exams tab of the Linear Algebra page: two mock Christmas exams (ids lx1 and lx2, added 18 Dec 2026 at the user's
// request: "a christmas exam based on previous questions in quizzes and the newly updated content"). The real exam is
// the midterm of 25 Dec (Class 53): 60 minutes, closed book, on Classes 35–52 (matrices, determinants, simultaneous
// linear equations), with a calculator provided, as the class post announced. Each mock has six questions in the
// in-class quizzes' style ([1], [2] …, parts (1), (2) …) on the kinds of question Quizzes 11–16 ask (sizes, products and
// the transpose; a Hermitian conjugate and a Hermitian or orthogonal matrix with unknowns; a 2 × 2 inverse and the
// Cayley–Hamilton theorem; determinants of every kind; a linear map from points; the sweeping-out method), and on the
// topics of the class posts added on 18 Dec (the trace, products of vectors, A² = O, alternating matrices, the
// definition by permutations, Sarrus' rule, elementary matrices, Cramer's rule, homogeneous systems, rotation with
// scaling). 100 points each, estimated as the AY2024 Christmas exam gives no split. No matrix of an in-class sheet or a
// past paper is reused (leakcheck.mjs); every answer is checked in verify.py (the MOCK CHRISTMAS EXAMS part).
// `calc` keeps the site's calculator on while their timer runs, since one is provided at the exam.
const R = String.raw;
const DEC18 = '2026-12-18';
const FOCUS = 'A practice Christmas exam in the in-class quizzes’ style: 60 minutes, closed book, on Classes 35–52 (matrices, determinants, simultaneous linear equations), like the real one on 25 Dec, where a calculator is provided (so the site’s calculator stays on during this timer). Work on paper, keep the answers exact, and when the time is up open each answer and tick the parts you got right.';

export const mocks = [
  {
    id: 'lx1', title: 'Mock Christmas Exam 1', minutes: 60, added: DEC18, focus: FOCUS, calc: true,
    qs: [
      {
        label: '[1]', topic: 'Matrices and products',
        stem: R`The matrices
$$\begin{gathered}A=\begin{pmatrix}1&-2&0\\3&1&-1\end{pmatrix}\\B=\begin{pmatrix}2&1\\0&-1\\1&3\end{pmatrix}\\C=\begin{pmatrix}1&2\\-1&0\end{pmatrix}\end{gathered}$$
are given.`,
        parts: [R`Give the size of each matrix, and list every product of two of them (a matrix times itself included) that is defined.`, R`Calculate $AB$ and $BA$.`, R`Calculate $B^T-2A$.`, R`Find $\operatorname{tr}(AB)$ and $\operatorname{tr}(BA)$.`],
        pts: [4, 6, 3, 3],
        answer: [R`(1) $A$: $2\times3$, $B$: $3\times2$, $C$: $2\times2$; defined: $AB$, $BA$, $BC$, $CA$ and $C^2$`, R`(2) $\mathord{AB=\begin{pmatrix}2&3\\5&-1\end{pmatrix}}$, $\mathord{BA=\begin{pmatrix}5&-3&-1\\-3&-1&1\\10&1&-3\end{pmatrix}}$`, R`(3) $\begin{pmatrix}0&4&1\\-5&-3&5\end{pmatrix}$`, R`(4) $1$ and $1$`],
        sol: R`
**(1)** $A$ is $2\times3$, $B$ is $3\times2$ and $C$ is $2\times2$. $XY$ needs the columns of $X$ to equal the rows of $Y$: $AB$ ($2\times2$), $BA$ ($3\times3$), $BC$ ($3\times2$), $CA$ ($2\times3$) and $C^2$ ($2\times2$). Not defined: $A^2$, $AC$, $B^2$ and $CB$.

**(2)** Row times column; for example the top-left entry of $AB$ is $1\cdot2+(-2)\cdot0+0\cdot1=2$:
$$\begin{gathered}AB=\begin{pmatrix}2&3\\5&-1\end{pmatrix}\\BA=\begin{pmatrix}5&-3&-1\\-3&-1&1\\10&1&-3\end{pmatrix}\end{gathered}$$

**(3)** $\mathord{B^T=\begin{pmatrix}2&0&1\\1&-1&3\end{pmatrix}}$, the same size as $A$, so
$$\begin{aligned}B^T-2A&=\begin{pmatrix}2-2&0+4&1-0\\1-6&-1-2&3+2\end{pmatrix}\\&=\begin{pmatrix}0&4&1\\-5&-3&5\end{pmatrix}\end{aligned}$$

**(4)** $\operatorname{tr}(AB)=2+(-1)=1$ and $\operatorname{tr}(BA)=5+(-1)+(-3)=1$: equal, as always, though $AB$ and $BA$ don't even have the same size.`,
      },
      {
        label: '[2]', topic: 'Complex matrices',
        stem: R`Let
$$K=\begin{pmatrix}1+i&2\\-3i&1-2i\\4&i\end{pmatrix}$$
and, with real numbers $u$, $v$ and $w$,
$$H=\begin{pmatrix}1&u+2i&0\\v-2i&4+(u-1)vi&w+i\\0&3-i&-2\end{pmatrix}$$`,
        parts: [R`Find the Hermitian conjugate $K^*$.`, R`Find every $u$, $v$ and $w$ that make $H$ Hermitian, and write $H$ in each case.`, R`Calculate $|H|$ in each case.`],
        pts: [4, 8, 4],
        answer: [R`(1) $\begin{pmatrix}1-i&3i&4\\2&1+2i&-i\end{pmatrix}$`, R`(2) $w=3$, and $u=v=0$ or $u=v=1$: $\mathord{H=\begin{pmatrix}1&2i&0\\-2i&4&3+i\\0&3-i&-2\end{pmatrix}}$ or $\mathord{H=\begin{pmatrix}1&1+2i&0\\1-2i&4&3+i\\0&3-i&-2\end{pmatrix}}$`, R`(3) $-10$ and $-8$`],
        sol: R`
**(1)** Conjugate every entry, then transpose ($3\times2$ becomes $2\times3$):
$$K^*=\begin{pmatrix}1-i&3i&4\\2&1+2i&-i\end{pmatrix}$$

**(2)** $H^*=H$ needs a real diagonal and $h_{ji}=\overline{h_{ij}}$. The pair in places $(1,2)$ and $(2,1)$: $v-2i=\overline{u+2i}=u-2i$, so $u=v$. The pair in places $(2,3)$ and $(3,2)$: $3-i=\overline{w+i}=w-i$, so $w=3$. The diagonal entry $4+(u-1)vi$ must be real: $(u-1)v=0$, and with $v=u$, $u(u-1)=0$, so $u=0$ or $u=1$. For $u=v=0$:
$$H=\begin{pmatrix}1&2i&0\\-2i&4&3+i\\0&3-i&-2\end{pmatrix}$$
and for $u=v=1$:
$$H=\begin{pmatrix}1&1+2i&0\\1-2i&4&3+i\\0&3-i&-2\end{pmatrix}$$

**(3)** Expand along row 1, whose last entry is $0$, with $\begin{vmatrix}4&3+i\\3-i&-2\end{vmatrix}=-8-(9+1)=-18$. For $u=v=0$:
$$\begin{aligned}|H|&=1\cdot(-18)-2i\cdot4i\\&=-18+8=-10\end{aligned}$$
and for $u=v=1$:
$$\begin{aligned}|H|&=-18-(1+2i)(-2+4i)\\&=-18+10=-8\end{aligned}$$
Both are real, as the determinant of a Hermitian matrix must be.`,
      },
      {
        label: '[3]', topic: 'Determinants',
        stem: R`Calculate the determinants in (1)–(3), and answer (4).`,
        parts: [R`$\begin{vmatrix}2&-1&3\\1&4&0\\-2&1&5\end{vmatrix}$, by Sarrus' rule`, R`$\begin{vmatrix}1&2&-1&3\\2&5&1&4\\-1&0&4&2\\3&7&1&8\end{vmatrix}$`, R`$\begin{vmatrix}2&3&0&0\\1&4&0&0\\5&-2&3&-1\\7&6&2&1\end{vmatrix}$`, R`$A$ and $B$ are $3\times3$ matrices with $|A|=2$ and $|B|=-3$. Find $|-2A|$, $|A^{-1}B^2|$ and $|A^TB|$.`],
        pts: [4, 5, 4, 5],
        answer: [R`(1) $72$`, R`(2) $-12$`, R`(3) $25$`, R`(4) $-16$, $\frac{9}{2}$ and $-6$`],
        sol: R`
**(1)** The three diagonals down to the right, minus the three down to the left:
$$\begin{aligned}&2\cdot4\cdot5+(-1)\cdot0\cdot(-2)+3\cdot1\cdot1\\&\quad-3\cdot4\cdot(-2)-2\cdot0\cdot1-(-1)\cdot1\cdot5\\&=40+0+3+24-0+5=72\end{aligned}$$

**(2)** Clear column 1 under the $1$: row 2 $-\,2\times$ row 1, row 3 $+$ row 1 and row 4 $-\,3\times$ row 1 (no change to the determinant), then expand along column 1:
$$\begin{aligned}&\begin{vmatrix}1&2&-1&3\\0&1&3&-2\\0&2&3&5\\0&1&4&-1\end{vmatrix}\\&=\begin{vmatrix}1&3&-2\\2&3&5\\1&4&-1\end{vmatrix}\\&=1(-3-20)-3(-2-5)-2(8-3)\\&=-23+21-10=-12\end{aligned}$$

**(3)** The block at the top right is zero, so it is a block triangle:
$$\begin{vmatrix}2&3\\1&4\end{vmatrix}\cdot\begin{vmatrix}3&-1\\2&1\end{vmatrix}=5\cdot5=25$$

**(4)** A factor comes out of each of the $3$ rows, products split, $|A^{-1}|=\frac{1}{|A|}$ and $|A^T|=|A|$:
$$\begin{gathered}|-2A|=(-2)^3\cdot2=-16\\|A^{-1}B^2|=\frac{1}{2}\cdot(-3)^2=\frac{9}{2}\\|A^TB|=2\cdot(-3)=-6\end{gathered}$$`,
      },
      {
        label: '[4]', topic: 'Inverses and the Cayley–Hamilton theorem',
        stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}1&0&2\\2&1&0\\0&1&1\end{pmatrix}\\B=\begin{pmatrix}3&-1\\2&1\end{pmatrix}\end{gathered}$$`,
        parts: [R`Find $A^{-1}$.`, R`Write the Cayley–Hamilton equation of $B$.`, R`Calculate $B^4-3B^3+2B^2+B-4I$.`],
        pts: [8, 3, 5],
        answer: [R`(1) $\mathord{A^{-1}=\frac{1}{5}\begin{pmatrix}1&2&-2\\-2&1&4\\2&-1&1\end{pmatrix}}$`, R`(2) $B^2-4B+5I=O$`, R`(3) $-9I$`],
        sol: R`
**(1)** Along row 1, $|A|=1\cdot(1-0)-0+2\cdot(2-0)=5$. The cofactors are $1,-2,2$ (row 1), $2,1,-1$ (row 2) and $-2,4,1$ (row 3); transpose them and divide by $5$:
$$A^{-1}=\frac{1}{5}\begin{pmatrix}1&2&-2\\-2&1&4\\2&-1&1\end{pmatrix}$$
Check: $A\operatorname{adj}A=5I$.

**(2)** The sum of the diagonal is $3+1=4$ and $|B|=3+2=5$:
$$B^2-4B+5I=O$$

**(3)** Divide $x^4-3x^3+2x^2+x-4$ by $x^2-4x+5$:
$$\begin{aligned}&x^4-3x^3+2x^2+x-4\\&=(x^2-4x+5)(x^2+x+1)-9\end{aligned}$$
The bracket is $O$ at $B$, so the polynomial is $-9I$. (Directly: $\mathord{B^2=\begin{pmatrix}7&-4\\8&-1\end{pmatrix}}$, and so on.)`,
      },
      {
        label: '[5]', topic: 'Linear transformations',
        stem: R`A linear transformation $f$ of the plane sends $\mathrm P(2,1)$ to $\mathrm P'(a,1)$, $\mathrm Q(1,1)$ to $\mathrm Q'(2,b)$, and $\mathrm R(4,3)$ to $\mathrm R'(5,7)$.`,
        parts: [R`Find $a$ and $b$.`, R`Find the matrix $A$ of $f$.`, R`Find the point $\mathrm S$ that $f$ sends to $\mathrm S'(1,4)$.`, R`$g$ is the rotation through $90^\circ$ about the origin. Find the matrix of $f$ followed by $g$.`],
        pts: [4, 5, 4, 3],
        answer: [R`(1) $a=1$, $b=3$`, R`(2) $\mathord{A=\begin{pmatrix}-1&3\\-2&5\end{pmatrix}}$`, R`(3) $\mathrm S(-7,-2)$`, R`(4) $\mathord{R_{90^\circ}A=\begin{pmatrix}2&-5\\-1&3\end{pmatrix}}$`],
        sol: R`
**(1)** $\mathrm R=\mathrm P+2\mathrm Q$, since $(2,1)+2(1,1)=(4,3)$, so $\mathrm R'=\mathrm P'+2\mathrm Q'$: $(a+4,\ 1+2b)=(5,7)$, $a=1$ and $b=3$.

**(2)** $A=M'M^{-1}$, with the points as columns:
$$\begin{aligned}A&=\begin{pmatrix}1&2\\1&3\end{pmatrix}\begin{pmatrix}2&1\\1&1\end{pmatrix}^{-1}\\&=\begin{pmatrix}1&2\\1&3\end{pmatrix}\begin{pmatrix}1&-1\\-1&2\end{pmatrix}\\&=\begin{pmatrix}-1&3\\-2&5\end{pmatrix}\end{aligned}$$
Check: $A\mathrm P=(-2+3,\ -4+5)=(1,1)$.

**(3)** $|A|=-5+6=1$, so $\mathord{A^{-1}=\begin{pmatrix}5&-3\\2&-1\end{pmatrix}}$ and $\mathrm S=A^{-1}\mathrm S'=(5-12,\ 2-4)=(-7,-2)$. Check: $A\mathrm S=(7-6,\ 14-10)=(1,4)$.

**(4)** $f$ acts first, so it stands on the right:
$$\begin{aligned}R_{90^\circ}A&=\begin{pmatrix}0&-1\\1&0\end{pmatrix}\begin{pmatrix}-1&3\\-2&5\end{pmatrix}\\&=\begin{pmatrix}2&-5\\-1&3\end{pmatrix}\end{aligned}$$`,
      },
      {
        label: '[6]', topic: 'Simultaneous linear equations',
        stem: R`Answer each part with the method it names.`,
        parts: [R`Solve $\begin{cases}x+2y-z=2\\2x+3y+z=5\\3x+5y=7\end{cases}$ by the sweeping-out method, with a parameter if the roots are indeterminate, and give the degree of freedom.`, R`Solve $\begin{cases}2x-y=7\\3x+2y=0\end{cases}$ by Cramer's rule.`, R`For which $k$ does $\begin{cases}x+y+z=0\\x+3y+kz=0\\2x+4y+3z=0\end{cases}$ have roots other than $\mathbf 0$? Find them.`],
        pts: [8, 5, 5],
        answer: [R`(1) $(x,y,z)=(4-5t,\ -1+3t,\ t)$ for any number $t$; degree of freedom $1$`, R`(2) $x=2$, $y=-3$`, R`(3) $k=2$; the roots are $t(-1,-1,2)$`],
        sol: R`
**(1)** Row 2 $-\,2\times$ row 1 and row 3 $-\,3\times$ row 1, then row 3 $-$ row 2:
$$\left(\begin{array}{ccc|c}1&2&-1&2\\0&-1&3&1\\0&0&0&0\end{array}\right)$$
Row 2 $\times(-1)$, then row 1 $-\,2\times$ row 2:
$$\left(\begin{array}{ccc|c}1&0&5&4\\0&1&-3&-1\\0&0&0&0\end{array}\right)$$
Both ranks are $2<3$: indeterminate, with $3-2=1$ parameter. With $z=t$: $y=-1+3t$ and $x=4-5t$. Check in the first equation: $4-5t-2+6t-t=2$.

**(2)** $|A|=\begin{vmatrix}2&-1\\3&2\end{vmatrix}=4+3=7$, so
$$\begin{gathered}x=\frac{1}{7}\begin{vmatrix}7&-1\\0&2\end{vmatrix}=\frac{14}{7}=2\\y=\frac{1}{7}\begin{vmatrix}2&7\\3&0\end{vmatrix}=\frac{-21}{7}=-3\end{gathered}$$

**(3)** There are roots other than $\mathbf 0$ exactly when $|A|=0$:
$$\begin{aligned}|A|&=1(9-4k)-1(3-2k)+1(4-6)\\&=4-2k\end{aligned}$$
so $k=2$. Then row 2 $-$ row 1 and row 3 $-\,2\times$ row 1 both give $(0,2,1)$: rank $2$, one parameter. With $z=2t$: $y=-t$ and $x=-y-z=-t$, so the roots are $t(-1,-1,2)$.`,
      },
    ],
  },
  {
    id: 'lx2', title: 'Mock Christmas Exam 2', minutes: 60, added: DEC18, focus: FOCUS, calc: true,
    qs: [
      {
        label: '[1]', topic: 'Matrices, the trace and the zero product',
        stem: R`Let $\mathbf u=(1,-2,2)^T$ and $\mathbf v=(3,0,-1)^T$, and
$$A=\begin{pmatrix}2&1&0\\-1&3&4\\0&2&-2\end{pmatrix}$$`,
        parts: [R`Calculate $\mathbf u^T\mathbf v$ and $\mathbf u\mathbf v^T$.`, R`Find all real $x$ and $y$ with $\begin{pmatrix}x&4\\-1&y\end{pmatrix}^2=O$.`, R`Find $\operatorname{tr}A$ and $\operatorname{tr}(A^TA)$.`, R`Write $\mathord{C=\begin{pmatrix}1&4\\0&3\end{pmatrix}}$ as a symmetric matrix plus an alternating one.`],
        pts: [5, 5, 3, 3],
        answer: [R`(1) $1$, and $\begin{pmatrix}3&0&-1\\-6&0&2\\6&0&-2\end{pmatrix}$`, R`(2) $x=2$, $y=-2$, or $x=-2$, $y=2$`, R`(3) $3$ and $39$`, R`(4) $\begin{pmatrix}1&2\\2&3\end{pmatrix}+\begin{pmatrix}0&2\\-2&0\end{pmatrix}$`],
        sol: R`
**(1)** $\mathbf u^T\mathbf v=3+0-2=1$, a number. Row $i$ of $\mathbf u\mathbf v^T$ is $u_i\mathbf v^T$:
$$\mathbf u\mathbf v^T=\begin{pmatrix}3&0&-1\\-6&0&2\\6&0&-2\end{pmatrix}$$

**(2)** By the Cayley–Hamilton theorem a $2\times2$ matrix squares to $O$ exactly when the sum of its diagonal and its determinant are both $0$: $x+y=0$ and $xy+4=0$. So $y=-x$ and $4-x^2=0$: $x=2$, $y=-2$, or $x=-2$, $y=2$. Check the first:
$$\begin{aligned}&\begin{pmatrix}2&4\\-1&-2\end{pmatrix}^2\\&=\begin{pmatrix}4-4&8-8\\-2+2&-4+4\end{pmatrix}=O\end{aligned}$$

**(3)** $\operatorname{tr}A=2+3-2=3$. The diagonal of $A^TA$ holds the squared lengths of the columns of $A$, so $\operatorname{tr}(A^TA)$ is the sum of the squares of all the entries: $4+1+0+1+9+16+0+4+4=39$.

**(4)** $S=\frac{1}{2}(C+C^T)$ and $K=\frac{1}{2}(C-C^T)$:
$$C=\begin{pmatrix}1&2\\2&3\end{pmatrix}+\begin{pmatrix}0&2\\-2&0\end{pmatrix}$$`,
      },
      {
        label: '[2]', topic: 'Orthogonal and unitary matrices',
        stem: R`Let $\mathord{Q=\frac{1}{5}\begin{pmatrix}3&a\\b&3\end{pmatrix}}$ with real numbers $a>0$ and $b$, and
$$\begin{gathered}U=\frac{1}{\sqrt2}\begin{pmatrix}1&i\\1&-i\end{pmatrix}\\P=\frac{1}{3}\begin{pmatrix}2&2&1\\-2&1&2\\1&-2&2\end{pmatrix}\end{gathered}$$`,
        parts: [R`Find $a$ and $b$ so that $Q$ is orthogonal.`, R`Show that $U$ is unitary, and find $U^{-1}$.`, R`$P$ is orthogonal. Solve $\mathord{P\mathbf x=\begin{pmatrix}3\\3\\3\end{pmatrix}}$.`],
        pts: [6, 5, 5],
        answer: [R`(1) $a=4$, $b=-4$`, R`(2) $U^*U=I$, and $\mathord{U^{-1}=U^*=\frac{1}{\sqrt2}\begin{pmatrix}1&1\\-i&i\end{pmatrix}}$`, R`(3) $\mathbf x=(1,1,5)^T$`],
        sol: R`
**(1)** $Q^TQ=I$ needs columns of length $1$, $9+b^2=25$ and $a^2+9=25$, at right angles, $3a+3b=0$. So $b=-a$ and $a^2=16$; with $a>0$, $a=4$ and $b=-4$:
$$Q=\frac{1}{5}\begin{pmatrix}3&4\\-4&3\end{pmatrix}$$

**(2)** $\mathord{U^*=\frac{1}{\sqrt2}\begin{pmatrix}1&1\\-i&i\end{pmatrix}}$ (conjugate, then transpose), and
$$U^*U=\frac{1}{2}\begin{pmatrix}1+1&i-i\\-i+i&1+1\end{pmatrix}=I$$
So $U$ is unitary, and $U^{-1}=U^*$.

**(3)** For an orthogonal matrix $P^{-1}=P^T$:
$$\begin{aligned}\mathbf x&=P^T\begin{pmatrix}3\\3\\3\end{pmatrix}=\frac{1}{3}\begin{pmatrix}6-6+3\\6+3-6\\3+6+6\end{pmatrix}\\&=\begin{pmatrix}1\\1\\5\end{pmatrix}\end{aligned}$$
Check: $P\mathbf x=\frac{1}{3}(2+2+5,\ -2+1+10,\ 1-2+10)=(3,3,3)$.`,
      },
      {
        label: '[3]', topic: 'Determinants',
        stem: R`Answer each part.`,
        parts: [R`How many terms does the definition of a $6\times6$ determinant have, and which sign does the term $a_{14}a_{21}a_{33}a_{42}$ of a $4\times4$ determinant carry?`, R`Find $D_4=\begin{vmatrix}x&1&1&1\\1&x&1&1\\1&1&x&1\\1&1&1&x\end{vmatrix}$ as a product of factors, and then $D_n$, the $n\times n$ determinant with $x$ on the diagonal and $1$ elsewhere.`, R`Calculate $\begin{vmatrix}2&1&1&0\\0&3&2&1\\1&0&2&1\\2&1&0&3\end{vmatrix}$.`, R`Find every $\lambda$ with $\begin{vmatrix}\lambda-1&2\\3&\lambda-2\end{vmatrix}=0$.`],
        pts: [4, 6, 5, 5],
        answer: [R`(1) $6!=720$; $+$`, R`(2) $D_4=(x+3)(x-1)^3$, $D_n=(x+n-1)(x-1)^{n-1}$`, R`(3) $40$`, R`(4) $\lambda=4$ and $\lambda=-1$`],
        sol: R`
**(1)** $6!=720$ terms. The term $a_{14}a_{21}a_{33}a_{42}$ has the column numbers $(4,1,3,2)$, with the inversions $4>1$, $4>3$, $4>2$ and $3>2$: $4$, even, so it carries $+$.

**(2)** Every row adds up to $x+3$. Add rows 2, 3 and 4 to row 1 and take $x+3$ out, then subtract row 1 from each other row:
$$\begin{aligned}D_4&=(x+3)\begin{vmatrix}1&1&1&1\\1&x&1&1\\1&1&x&1\\1&1&1&x\end{vmatrix}\\&=(x+3)\begin{vmatrix}1&1&1&1\\0&x-1&0&0\\0&0&x-1&0\\0&0&0&x-1\end{vmatrix}\\&=(x+3)(x-1)^3\end{aligned}$$
In the same way every row of $D_n$ adds up to $x+n-1$, and $D_n=(x+n-1)(x-1)^{n-1}$.

**(3)** It is $\begin{pmatrix}A&B\\B&A\end{pmatrix}$ with $\mathord{A=\begin{pmatrix}2&1\\0&3\end{pmatrix}}$ and $\mathord{B=\begin{pmatrix}1&0\\2&1\end{pmatrix}}$, so
$$\begin{aligned}|A+B|\,|A-B|&=\begin{vmatrix}3&1\\2&4\end{vmatrix}\begin{vmatrix}1&1\\-2&2\end{vmatrix}\\&=10\cdot4=40\end{aligned}$$

**(4)** $(\lambda-1)(\lambda-2)-6=\lambda^2-3\lambda-4=(\lambda-4)(\lambda+1)$, which is $0$ for $\lambda=4$ and $\lambda=-1$.`,
      },
      {
        label: '[4]', topic: 'Inverses and elementary matrices',
        stem: R`Let
$$\begin{gathered}A=\begin{pmatrix}5&2\\3&1\end{pmatrix}\\B=\begin{pmatrix}1&1&0\\0&1&1\\1&0&2\end{pmatrix}\end{gathered}$$`,
        parts: [R`Find $A^{-1}$.`, R`Find $B^{-1}$ by row reduction of $(B\mid I)$.`, R`$E_1$ is the $3\times3$ elementary matrix of "row 3 $-$ row 1", and $E_2$ that of "swap rows 2 and 3". Write them, and calculate $E_2E_1B$.`],
        pts: [4, 7, 5],
        answer: [R`(1) $\mathord{A^{-1}=\begin{pmatrix}-1&2\\3&-5\end{pmatrix}}$`, R`(2) $\mathord{B^{-1}=\frac{1}{3}\begin{pmatrix}2&-2&1\\1&2&-1\\-1&1&1\end{pmatrix}}$`, R`(3) $\mathord{E_1=\begin{pmatrix}1&0&0\\0&1&0\\-1&0&1\end{pmatrix}}$, $\mathord{E_2=\begin{pmatrix}1&0&0\\0&0&1\\0&1&0\end{pmatrix}}$, $\mathord{E_2E_1B=\begin{pmatrix}1&1&0\\0&-1&2\\0&1&1\end{pmatrix}}$`],
        sol: R`
**(1)** $|A|=5-6=-1$, so
$$A^{-1}=\frac{1}{-1}\begin{pmatrix}1&-2\\-3&5\end{pmatrix}=\begin{pmatrix}-1&2\\3&-5\end{pmatrix}$$

**(2)** Row 3 $-$ row 1, then row 3 $+$ row 2:
$$\left(\begin{array}{ccc|ccc}1&1&0&1&0&0\\0&1&1&0&1&0\\0&0&3&-1&1&1\end{array}\right)$$
Then row 3 $\div3$, row 2 $-$ row 3 and row 1 $-$ row 2 leave $I$ on the left, and on the right
$$B^{-1}=\frac{1}{3}\begin{pmatrix}2&-2&1\\1&2&-1\\-1&1&1\end{pmatrix}$$
Check row 1 of $BB^{-1}$: $\frac{1}{3}(2+1,\ -2+2,\ 1-1)=(1,0,0)$.

**(3)** Each is its row operation done to $I$:
$$\begin{gathered}E_1=\begin{pmatrix}1&0&0\\0&1&0\\-1&0&1\end{pmatrix}\\E_2=\begin{pmatrix}1&0&0\\0&0&1\\0&1&0\end{pmatrix}\end{gathered}$$
$E_1B$ subtracts row 1 from row 3, and $E_2$ then swaps rows 2 and 3:
$$E_2E_1B=\begin{pmatrix}1&1&0\\0&-1&2\\0&1&1\end{pmatrix}$$`,
      },
      {
        label: '[5]', topic: 'Linear transformations and rotations',
        stem: R`Let $\mathord{A=\begin{pmatrix}1&-\sqrt3\\\sqrt3&1\end{pmatrix}}$, and let $f$ be the linear transformation $f(x,y)=(2x-y,\ x+3y)$.`,
        parts: [R`Write $A$ as $rR_\theta$, and find $A^3$.`, R`Find the image of the point $(1,1)$ under $A$.`, R`Find the matrix of $f$, and the point that $f$ sends to $(1,4)$.`],
        pts: [5, 3, 6],
        answer: [R`(1) $A=2R_{60^\circ}$, $A^3=8R_{180^\circ}=-8I$`, R`(2) $(1-\sqrt3,\ 1+\sqrt3)$`, R`(3) $\begin{pmatrix}2&-1\\1&3\end{pmatrix}$; the point $(1,1)$`],
        sol: R`
**(1)** Here $a=1$ and $b=\sqrt3$: $r=\sqrt{1+3}=2$, $\cos\theta=\frac{1}{2}$ and $\sin\theta=\frac{\sqrt3}{2}$, so $\theta=60^\circ$ and $A=2R_{60^\circ}$. Then $A^3=2^3R_{180^\circ}=8\cdot(-I)=-8I$.

**(2)** $A\begin{pmatrix}1\\1\end{pmatrix}=\begin{pmatrix}1-\sqrt3\\\sqrt3+1\end{pmatrix}$: the point turns through $60^\circ$ and its distance from $\mathrm O$ doubles.

**(3)** The columns are the images of $(1,0)$ and $(0,1)$, which are $(2,1)$ and $(-1,3)$:
$$[f]=\begin{pmatrix}2&-1\\1&3\end{pmatrix},\quad|[f]|=7$$
So the point is $[f]^{-1}(1,4)=\frac{1}{7}(3\cdot1+1\cdot4,\ -1\cdot1+2\cdot4)=(1,1)$. Check: $f(1,1)=(2-1,\ 1+3)=(1,4)$.`,
      },
      {
        label: '[6]', topic: 'Simultaneous linear equations',
        stem: R`Consider, with constants $a$ and $b$,
$$\begin{cases}x+y+z=1\\x+2y+3z=3\\2x+3y+az=b\end{cases}$$`,
        parts: [R`Find $|A|$ for the coefficient matrix $A$.`, R`For which $a$ and $b$ are the roots unique, indeterminate, or incompatible (no roots)?`, R`Solve with $a=4$ and $b=4$, and give the degree of freedom.`, R`Solve with $a=5$ and $b=6$ by Cramer's rule.`],
        pts: [3, 5, 5, 5],
        answer: [R`(1) $|A|=a-4$`, R`(2) Unique when $a\ne4$; when $a=4$, indeterminate if $b=4$ and incompatible if $b\ne4$`, R`(3) $(x,y,z)=(-1+t,\ 2-2t,\ t)$; degree of freedom $1$`, R`(4) $x=1$, $y=-2$, $z=2$`],
        sol: R`
**(1)** Along row 1: $|A|=1(2a-9)-1(a-6)+1(3-4)=a-4$.

**(2)** For $a\ne4$, $|A|\ne0$: unique roots for every $b$. For $a=4$, row 2 $-$ row 1 and row 3 $-\,2\times$ row 1, then row 3 $-$ row 2:
$$\left(\begin{array}{ccc|c}1&1&1&1\\0&1&2&2\\0&0&0&b-4\end{array}\right)$$
So $b=4$ leaves both ranks $2$: indeterminate; $b\ne4$ leaves the row $0=b-4$: incompatible.

**(3)** From the rows above with $b=4$: $z=t$, $y=2-2t$ and $x=1-y-z=-1+t$. One parameter: the degree of freedom is $3-2=1$.

**(4)** Now $|A|=5-4=1$, so each root is a determinant:
$$\begin{aligned}x&=\begin{vmatrix}1&1&1\\3&2&3\\6&3&5\end{vmatrix}=1\\y&=\begin{vmatrix}1&1&1\\1&3&3\\2&6&5\end{vmatrix}=-2\\z&=\begin{vmatrix}1&1&1\\1&2&3\\2&3&6\end{vmatrix}=2\end{aligned}$$
Check: $1-2+2=1$, $1-4+6=3$ and $2-6+10=6$.`,
      },
    ],
  },
];
