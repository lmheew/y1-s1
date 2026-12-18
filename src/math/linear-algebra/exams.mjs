// The Exams tab of the Linear Algebra page: four mock Christmas exams. The real exam is the midterm of 25 Dec (Class 53):
// 60 minutes, closed book, on Classes 35–52 (matrices, determinants, simultaneous linear equations), with a calculator
// provided, as the class post announced.
// - Mocks 1 and 2 (lx3 and lx4, added 18 Dec 2026 at the user's request, from last year's paper: "update the exam generator
//   with this format") are laid out like the last two Christmas exams, AY2024 and AY2025: [1] four matrices of different
//   sizes (true or false on the complex 2×2: regular, Hermitian, unitary; every product of two different ones that is
//   defined; the Hermitian conjugates; every determinant; every inverse), [2] a linear map from two points (an area or a
//   parallelogram's fourth vertex, its matrix, a point found backwards, a rotation), [3] four equations in four unknowns
//   with parameters, [4] a 4×4 determinant and a patterned one. Points as estimated for those papers (they give none).
// - Mocks 3 and 4 (lx1 and lx2, added earlier that day: "a christmas exam based on previous questions in quizzes and the
//   newly updated content") have six questions in the in-class quizzes' style on the kinds of question Quizzes 11–16 ask
//   and the topics of the class posts. Their ids stay, so ticks saved for them still show.
// No matrix of an in-class sheet or a past paper is reused (leakcheck.mjs); every answer is checked in verify.py (the
// MOCK CHRISTMAS EXAMS part). `calc` keeps the site's calculator on while their timer runs, since one is provided at the exam.
const R = String.raw;
const DEC18 = '2026-12-18';
const FOCUS_AY = 'A practice Christmas exam laid out like the last two (the AY2024 and AY2025 papers): four problems in 60 minutes, closed book, on Classes 35–52 (matrices, determinants, simultaneous linear equations), like the real one on 25 Dec, where a calculator is provided (so the site’s calculator stays on during this timer). Work on paper, keep the answers exact, and when the time is up open each answer and tick the parts you got right.';
const FOCUS = 'A practice exam in the in-class quizzes’ style, six questions instead of the real paper’s four: 60 minutes, closed book, on Classes 35–52 (matrices, determinants, simultaneous linear equations), like the real one on 25 Dec, where a calculator is provided (so the site’s calculator stays on during this timer). Work on paper, keep the answers exact, and when the time is up open each answer and tick the parts you got right.';

export const mocks = [
  {
    id: 'lx3', title: 'Mock Christmas Exam 1', minutes: 60, added: DEC18, focus: FOCUS_AY, calc: true,
    qs: [
      {
        label: '[1]', topic: 'True or false, products, conjugates, determinants and inverses',
        stem: R`Four matrices are given:
$$\begin{gathered}A=\begin{pmatrix}1&-2&3\\0&2&-1\end{pmatrix}\\B=\begin{pmatrix}2&1+i\\1-i&-1\end{pmatrix}\\C=\begin{pmatrix}2&-1&1\\-1&0&-1\\1&-1&1\end{pmatrix}\\D=\begin{pmatrix}2&-1&0&3\\1&4&-2&1\\-3&2&5&0\\3&12&-6&3\end{pmatrix}\end{gathered}$$`,
        labels: ['1a', '1b', '1c', '2', '3', '4', '5'],
        parts: [R`True or false: $B$ is regular.`, R`True or false: $B$ is Hermitian.`, R`True or false: $B$ is unitary.`,
          R`Find every product $XY$ of two different matrices from $A$, $B$, $C$ and $D$ that is defined. Squares such as $B^2$ are not needed.`,
          R`Write down the Hermitian conjugates $A^*$, $B^*$, $C^*$ and $D^*$.`,
          R`Find every determinant of the four matrices that is defined, with your working.`,
          R`Find every inverse of the four matrices that exists, with your working.`],
        pts: [2, 2, 2, 8, 6, 8, 9],
        answer: [R`(1a) True`, R`(1b) True`, R`(1c) False`,
          R`(2) Only $BA$ and $AC$ are defined: $\mathord{BA=\begin{pmatrix}2&-2+2i&5-i\\1-i&-4+2i&4-3i\end{pmatrix}}$ and $\mathord{AC=\begin{pmatrix}7&-4&6\\-3&1&-3\end{pmatrix}}$`,
          R`(3) $\mathord{A^*=\begin{pmatrix}1&0\\-2&2\\3&-1\end{pmatrix}}$, $B^*=B$, $C^*=C$ and $\mathord{D^*=\begin{pmatrix}2&1&-3&3\\-1&4&2&12\\0&-2&5&-6\\3&1&0&3\end{pmatrix}}$`,
          R`(4) $|B|=-4$, $|C|=-1$ and $|D|=0$ ($A$ is not square)`,
          R`(5) $\mathord{B^{-1}=\frac{1}{4}\begin{pmatrix}1&1+i\\1-i&-2\end{pmatrix}}$ and $\mathord{C^{-1}=\begin{pmatrix}1&0&-1\\0&-1&-1\\-1&-1&1\end{pmatrix}}$; $D$ has no inverse ($|D|=0$) and $A$ is not square`],
        sol: R`**(1a)** $|B|=2\cdot(-1)-(1+i)(1-i)=-2-2=-4$, not $0$: $B$ has an inverse, so it is regular. True.

**(1b)** To get $B^*$, transpose $B$ and take the conjugate of each entry. The $1+i$ and $1-i$ trade places, and conjugating turns each back into what stood there; the real diagonal is unchanged. So $B^*=B$: Hermitian. True.

**(1c)** Unitary means $B^*B=I$. Here $\mathord{B^*B=B^2=\begin{pmatrix}6&1+i\\1-i&3\end{pmatrix}}\ne I$. False.

**(2) Sizes.** $A$ is $2\times3$, $B$ is $2\times2$, $C$ is $3\times3$ and $D$ is $4\times4$. $XY$ needs the columns of $X$ to equal the rows of $Y$, so only $BA$ ($2\times2$ times $2\times3$) and $AC$ ($2\times3$ times $3\times3$) work; $D$ multiplies none of the others, and $AB$, $CA$ fail too.

**(2) Products.** Row times column, with $i^2=-1$ in $BA$. Its first row is $(2,\ -4+2(1+i),\ 6-(1+i))=(2,\ -2+2i,\ 5-i)$, and the first row of $AC$ is $(2+2+3,\ -1+0-3,\ 1+2+3)=(7,-4,6)$.

**(3)** Each conjugate is the transpose with every entry conjugated. $B$ is Hermitian, so $B^*=B$. $A$, $C$ and $D$ are real, so theirs are plain transposes, and $C$ is symmetric, so $C^*=C$ too.

**(4)** Only square matrices have determinants; $|B|=-4$ from (1a). For $C$, expand along the second row, which has a $0$: $-(-1)\begin{vmatrix}-1&1\\-1&1\end{vmatrix}-(-1)\begin{vmatrix}2&-1\\1&-1\end{vmatrix}=0+(-1)=-1$. In $D$ the fourth row, $(3,12,-6,3)$, is $3$ times the second, $(1,4,-2,1)$, so $|D|=0$.

**(5) B.** $\mathord{B^{-1}=\frac{1}{|B|}\begin{pmatrix}-1&-(1+i)\\-(1-i)&2\end{pmatrix}}$: exchange the two diagonal entries, change the signs of the other two, and divide by $|B|=-4$.

**(5) C.** The cofactors of $C$, row by row, are $-1,\ 0,\ 1$; $0,\ 1,\ 1$; $1,\ 1,\ -1$. Transposed, they give the adjugate (here the same matrix, since $C$ is symmetric), and dividing it by $|C|=-1$ gives $C^{-1}$. Check: $CC^{-1}=I$. With $|D|=0$, $D$ has no inverse.`,
      },
      {
        label: '[2]', topic: 'A linear map and a rotation',
        stem: R`A linear transformation $f$ of the $xy$-plane moves the points $P(1,2)$ and $Q(3,1)$ to $P'(-3,0)$ and $Q'(1,5)$. $O$ is the origin.`,
        parts: [R`Find the area of the triangle $OPQ$.`, R`Find the matrix $A$ that represents $f$.`, R`Find the point $S$ that $f$ moves to $S'(4,5)$.`,
          R`Rotate $S'(4,5)$ about the origin through $45$ degrees counter-clockwise. Find the point $S''$ it lands on.`],
        pts: [5, 7, 6, 6],
        answer: [R`(1) $\frac{5}{2}$`, R`(2) $\mathord{A=\begin{pmatrix}1&-2\\2&-1\end{pmatrix}}$`, R`(3) $S(2,-1)$`, R`(4) $S''\left(-\frac{\sqrt2}{2},\ \frac{9\sqrt2}{2}\right)$`],
        sol: R`**(1)** $OPQ$ is half of the parallelogram spanned by the position vectors of $P$ and $Q$, whose area is the absolute value of their $2\times2$ determinant: $\frac{1}{2}\left|1\cdot1-3\cdot2\right|=\frac{5}{2}$.

**(2)** Put $P$ and $Q$ as the columns of $M$ and their images, in the same order, as the columns of $M'$. Then $AM=M'$, so $A=M'M^{-1}$. $\mathord{M=\begin{pmatrix}1&3\\2&1\end{pmatrix}}$ has $|M|=-5$ and $\mathord{M^{-1}=\frac{1}{5}\begin{pmatrix}-1&3\\2&-1\end{pmatrix}}$, so
$$\begin{aligned}A&=\frac{1}{5}\begin{pmatrix}-3&1\\0&5\end{pmatrix}\begin{pmatrix}-1&3\\2&-1\end{pmatrix}\\&=\frac{1}{5}\begin{pmatrix}5&-10\\10&-5\end{pmatrix}\end{aligned}$$

**(3)** $|A|=-1+4=3$, so $\mathord{A^{-1}=\frac{1}{3}\begin{pmatrix}-1&2\\-2&1\end{pmatrix}}$ and $\mathord{S=A^{-1}\begin{pmatrix}4\\5\end{pmatrix}=\begin{pmatrix}2\\-1\end{pmatrix}}$. Check: $\mathord{A\begin{pmatrix}2\\-1\end{pmatrix}=\begin{pmatrix}4\\5\end{pmatrix}}$.

**(4)** Turning through $45^\circ$ counter-clockwise multiplies by $\mathord{\begin{pmatrix}\cos45^\circ&-\sin45^\circ\\\sin45^\circ&\cos45^\circ\end{pmatrix}=\frac{\sqrt2}{2}\begin{pmatrix}1&-1\\1&1\end{pmatrix}}$. Applied to $(4,5)$: $x=\frac{\sqrt2}{2}(4-5)=-\frac{\sqrt2}{2}$ and $y=\frac{\sqrt2}{2}(4+5)=\frac{9\sqrt2}{2}$. Check: a rotation keeps length, $x^2+y^2=\frac{1}{2}+\frac{81}{2}=41=4^2+5^2$.`,
      },
      {
        label: '[3]', topic: 'Simultaneous equations',
        stem: R`Solve the system below. If the roots are indeterminate, give them with parameters.`,
        labels: [''],
        parts: [R`$\begin{cases}x_1+x_2=-6\\2x_1-2x_3+4x_4=-4\\x_1-x_2-2x_3+4x_4=2\\-2x_1-x_2+x_3-2x_4=8\end{cases}$`],
        pts: [20],
        answer: [R`The roots are indeterminate (two parameters): $x_1=-2+s-2t$, $x_2=-4-s+2t$, $x_3=s$, $x_4=t$`],
        sol: R`**First column.** In the augmented matrix, clear the first column with $R_2-2R_1$, $R_3-R_1$ and $R_4+2R_1$. The new rows are $(0,-2,-2,4\mid8)$, $(0,-2,-2,4\mid8)$ and $(0,1,1,-2\mid-4)$.

**Second column.** All three are multiples of $(0,1,1,-2\mid-4)$; keeping that one, the other two become zero. So both the coefficient matrix and the augmented matrix have rank $2$: there are roots, and $4-2=2$ unknowns are free, so two parameters.

**Reduced form.** $R_1-(0,1,1,-2\mid-4)$ gives $(1,0,-1,2\mid-2)$. So $x_1-x_3+2x_4=-2$ and $x_2+x_3-2x_4=-4$.

**Parameters.** Let $x_3=s$ and $x_4=t$: then $x_1=-2+s-2t$ and $x_2=-4-s+2t$. Check them in all four equations.`,
      },
      {
        label: '[4]', topic: 'Determinants',
        stem: R`Calculate the two determinants, with your working.`,
        parts: [R`$\begin{vmatrix}-3&-2&4&1\\0&2&-1&0\\2&-3&-2&0\\-1&3&-2&-3\end{vmatrix}$`,
          R`$\begin{vmatrix}1&2&0&0&0&2\\2&1&2&0&0&0\\0&2&1&2&0&0\\0&0&2&1&2&0\\0&0&0&2&1&2\\2&0&0&0&2&1\end{vmatrix}$`],
        pts: [10, 9],
        answer: [R`(1) $-36$`, R`(2) $-135$`],
        sol: R`**(1)** The fourth column has two zeros, so expand along it: only its $1$ (row 1) and $-3$ (row 4) count. The determinant is $1\cdot(-1)^{1+4}\begin{vmatrix}0&2&-1\\2&-3&-2\\-1&3&-2\end{vmatrix}+(-3)\cdot(-1)^{4+4}\begin{vmatrix}-3&-2&4\\0&2&-1\\2&-3&-2\end{vmatrix}$.

**(1) continued.** Both $3\times3$ determinants are $9$, so it is $-9-27=-36$.

**(2) Blocks.** Every row has $1$ on the diagonal and $2$ on both sides of it, wrapping round from the last column to the first. In $3\times3$ blocks it reads $\begin{pmatrix}X&Y\\Y&X\end{pmatrix}$, with $\mathord{X=\begin{pmatrix}1&2&0\\2&1&2\\0&2&1\end{pmatrix}}$ and $\mathord{Y=\begin{pmatrix}0&0&2\\0&0&0\\2&0&0\end{pmatrix}}$.

**(2) Factor.** Adding columns 4–6 to columns 1–3 and then subtracting rows 1–3 from rows 4–6 changes nothing, and leaves a block triangle: $\begin{vmatrix}X&Y\\Y&X\end{vmatrix}=\begin{vmatrix}X+Y&Y\\O&X-Y\end{vmatrix}=|X+Y|\,|X-Y|$.

**(2) Two $3\times3$ determinants.** $|X+Y|=\begin{vmatrix}1&2&2\\2&1&2\\2&2&1\end{vmatrix}=5$ and $|X-Y|=\begin{vmatrix}1&2&-2\\2&1&2\\-2&2&1\end{vmatrix}=-27$, so the $6\times6$ determinant is $5\cdot(-27)=-135$.`,
      },
    ],
  },
  {
    id: 'lx4', title: 'Mock Christmas Exam 2', minutes: 60, added: DEC18, focus: FOCUS_AY, calc: true,
    qs: [
      {
        label: '[1]', topic: 'True or false, products, conjugates, determinants and inverses',
        stem: R`Four matrices are given:
$$\begin{gathered}A=\begin{pmatrix}-1&-1&-3\\0&1&1\\2&-2&0\end{pmatrix}\\B=\begin{pmatrix}1&2-i&-1&3\\0&4&0&-2\\-2&1&2&3+i\\3&-1&-3&1\end{pmatrix}\\C=\begin{pmatrix}0&i\\i&0\end{pmatrix},\qquad D=\begin{pmatrix}2&-1\\-3&1\\1&4\end{pmatrix}\end{gathered}$$`,
        labels: ['1a', '1b', '1c', '2', '3', '4', '5'],
        parts: [R`True or false: $C$ is regular.`, R`True or false: $C$ is Hermitian.`, R`True or false: $C$ is unitary.`,
          R`Find every product $XY$ of two different matrices from $A$, $B$, $C$ and $D$ that is defined. Squares such as $C^2$ are not needed.`,
          R`Write down the Hermitian conjugates $A^*$, $B^*$, $C^*$ and $D^*$.`,
          R`Find every determinant of the four matrices that is defined, with your working.`,
          R`Find every inverse of the four matrices that exists, with your working.`],
        pts: [2, 2, 2, 8, 6, 8, 9],
        answer: [R`(1a) True`, R`(1b) False`, R`(1c) True`,
          R`(2) Only $AD$ and $DC$ are defined: $\mathord{AD=\begin{pmatrix}-2&-12\\-2&5\\10&-4\end{pmatrix}}$ and $\mathord{DC=\begin{pmatrix}-i&2i\\i&-3i\\4i&i\end{pmatrix}}$`,
          R`(3) $\mathord{A^*=\begin{pmatrix}-1&0&2\\-1&1&-2\\-3&1&0\end{pmatrix}}$, $\mathord{B^*=\begin{pmatrix}1&0&-2&3\\2+i&4&1&-1\\-1&0&2&-3\\3&-2&3-i&1\end{pmatrix}}$, $\mathord{C^*=\begin{pmatrix}0&-i\\-i&0\end{pmatrix}}$ and $\mathord{D^*=\begin{pmatrix}2&-3&1\\-1&1&4\end{pmatrix}}$`,
          R`(4) $|A|=2$, $|B|=0$ and $|C|=1$ ($D$ is not square)`,
          R`(5) $\mathord{A^{-1}=\frac{1}{2}\begin{pmatrix}2&6&2\\2&6&1\\-2&-4&-1\end{pmatrix}}$ and $\mathord{C^{-1}=C^*=\begin{pmatrix}0&-i\\-i&0\end{pmatrix}}$; $B$ has no inverse ($|B|=0$) and $D$ is not square`],
        sol: R`**(1a)** $|C|=0\cdot0-i\cdot i=-i^2=1$, not $0$: $C$ has an inverse, so it is regular. True.

**(1b)** $\mathord{C^*=\begin{pmatrix}0&-i\\-i&0\end{pmatrix}}$: the $i$ off the diagonal becomes $-i$, so $C^*\ne C$. Not Hermitian. False.

**(1c)** $\mathord{C^*C=\begin{pmatrix}0&-i\\-i&0\end{pmatrix}\begin{pmatrix}0&i\\i&0\end{pmatrix}=\begin{pmatrix}1&0\\0&1\end{pmatrix}}$, since $(-i)\cdot i=1$: unitary. True. A unitary matrix need not be Hermitian.

**(2) Sizes.** $A$ is $3\times3$, $B$ is $4\times4$, $C$ is $2\times2$ and $D$ is $3\times2$. $XY$ needs the columns of $X$ to equal the rows of $Y$, so only $AD$ ($3\times3$ times $3\times2$) and $DC$ ($3\times2$ times $2\times2$) work; $B$ multiplies none of the others.

**(2) Products.** Row times column. The first row of $AD$ is $(-2+3-3,\ 1-1-12)=(-2,-12)$, and the first row of $DC$ is $(2\cdot0-1\cdot i,\ 2\cdot i-1\cdot0)=(-i,\ 2i)$.

**(3)** Each conjugate is the transpose with every entry conjugated. In $B^*$ the $2-i$ and the $3+i$ move across the diagonal as $2+i$ and $3-i$; $C^*$ is the one found in (1b); $A$ and $D$ are real, so theirs are plain transposes.

**(4)** Only square matrices have determinants. For $A$, expand along the second row: $1\cdot\begin{vmatrix}-1&-3\\2&0\end{vmatrix}-1\cdot\begin{vmatrix}-1&-1\\2&-2\end{vmatrix}=6-4=2$. In $B$ the third column, $(-1,0,2,-3)$, is $-1$ times the first, so $|B|=0$. $|C|=1$ from (1a).

**(5) A.** The cofactors of $A$, row by row, are $2,\ 2,\ -2$; $6,\ 6,\ -4$; $2,\ 1,\ -1$. Transposed, they give the adjugate, and dividing it by $|A|=2$ gives $A^{-1}$. Check: $AA^{-1}=I$.

**(5) C.** $C$ is unitary, so $C^{-1}=C^*$. The $2\times2$ formula agrees: exchange the two diagonal entries, change the signs of the other two, and divide by $|C|=1$. With $|B|=0$, $B$ has no inverse.`,
      },
      {
        label: '[2]', topic: 'A linear map and a rotation',
        stem: R`A linear transformation $f$ of the $xy$-plane moves the points $P(2,-1)$ and $Q(1,3)$ to $P'(0,-3)$ and $Q'(7,2)$. The points $O$ (the origin), $P$, $R$ and $Q$, in this order, are the vertices of a parallelogram.`,
        parts: [R`Without finding the matrix of $f$, find the point $R'$ that $f$ moves $R$ to.`, R`Find the matrix $A$ that represents $f$.`, R`Find the point $S$ that $f$ moves to $S'(-1,4)$.`,
          R`Rotate $S'(-1,4)$ about the origin through $30$ degrees counter-clockwise. Find the point $S''$ it lands on.`],
        pts: [5, 7, 6, 6],
        answer: [R`(1) $R'(7,-1)$`, R`(2) $\mathord{A=\begin{pmatrix}1&2\\-1&1\end{pmatrix}}$`, R`(3) $S(-3,1)$`, R`(4) $S''\left(\frac{-4-\sqrt3}{2},\ \frac{-1+4\sqrt3}{2}\right)$`],
        sol: R`**(1)** In the parallelogram $OPRQ$ the side from $P$ to $R$ equals the side from $O$ to $Q$, so $R=P+Q=(3,2)$ as vectors from the origin. A linear map keeps sums, so $R'=P'+Q'=(7,-1)$.

**(2)** Put $P$ and $Q$ as the columns of $M$ and their images, in the same order, as the columns of $M'$. Then $AM=M'$, so $A=M'M^{-1}$. $\mathord{M=\begin{pmatrix}2&1\\-1&3\end{pmatrix}}$ has $|M|=7$ and $\mathord{M^{-1}=\frac{1}{7}\begin{pmatrix}3&-1\\1&2\end{pmatrix}}$, so
$$\begin{aligned}A&=\frac{1}{7}\begin{pmatrix}0&7\\-3&2\end{pmatrix}\begin{pmatrix}3&-1\\1&2\end{pmatrix}\\&=\frac{1}{7}\begin{pmatrix}7&14\\-7&7\end{pmatrix}\end{aligned}$$

**(3)** $|A|=1+2=3$, so $\mathord{A^{-1}=\frac{1}{3}\begin{pmatrix}1&-2\\1&1\end{pmatrix}}$ and $\mathord{S=A^{-1}\begin{pmatrix}-1\\4\end{pmatrix}=\begin{pmatrix}-3\\1\end{pmatrix}}$. Check: $\mathord{A\begin{pmatrix}-3\\1\end{pmatrix}=\begin{pmatrix}-1\\4\end{pmatrix}}$.

**(4)** The rotation through $30^\circ$ counter-clockwise is
$$\begin{pmatrix}\cos30^\circ&-\sin30^\circ\\\sin30^\circ&\cos30^\circ\end{pmatrix}=\begin{pmatrix}\frac{\sqrt3}{2}&-\frac{1}{2}\\\frac{1}{2}&\frac{\sqrt3}{2}\end{pmatrix}$$
Applied to $(-1,4)$: $x=-\frac{\sqrt3}{2}-2$ and $y=-\frac{1}{2}+2\sqrt3$. Check: a rotation keeps length, $x^2+y^2=17=(-1)^2+4^2$.`,
      },
      {
        label: '[3]', topic: 'Simultaneous equations',
        stem: R`Solve the system below. If the roots are indeterminate, give them with parameters.`,
        labels: [''],
        parts: [R`$\begin{cases}x_1+x_2+2x_3-5x_4=4\\x_1-2x_2-2x_3+2x_4=2\\2x_1-x_2+x_3-4x_4=5\\-x_1-2x_2+4x_4=-8\end{cases}$`],
        pts: [20],
        answer: [R`The roots are indeterminate (one parameter): $x_1=4+2t$, $x_2=2+t$, $x_3=-1+t$, $x_4=t$`],
        sol: R`**First column.** In the augmented matrix, clear the first column with $R_2-R_1$, $R_3-2R_1$ and $R_4+R_1$. The new rows are $(0,-3,-4,7\mid-2)$, $(0,-3,-3,6\mid-3)$ and $(0,-1,2,-1\mid-4)$.

**Second column.** Take the last one times $-1$, $(0,1,-2,1\mid4)$, as the pivot row. Adding $3$ times it to the other two gives $(0,0,-10,10\mid10)$ and $(0,0,-9,9\mid9)$, both multiples of $(0,0,1,-1\mid-1)$, so one of them becomes zero and both matrices have rank $3$. There are roots, and $4-3=1$ unknown is free: one parameter.

**Reduced form.** Clearing above the pivots: $(0,1,-2,1\mid4)+2(0,0,1,-1\mid-1)=(0,1,0,-1\mid2)$, and $R_1-(0,1,0,-1\mid2)-2(0,0,1,-1\mid-1)=(1,0,0,-2\mid4)$. So $x_1-2x_4=4$, $x_2-x_4=2$ and $x_3-x_4=-1$.

**Parameter.** Let $x_4=t$: then $x_1=4+2t$, $x_2=2+t$ and $x_3=-1+t$. Check them in all four equations.`,
      },
      {
        label: '[4]', topic: 'Determinants',
        stem: R`Calculate the two determinants, with your working.`,
        parts: [R`$\begin{vmatrix}0&0&2&2\\-3&0&-2&0\\-1&4&1&-1\\1&-1&3&-2\end{vmatrix}$`,
          R`$D_n$, the determinant of the $n\times n$ matrix with $\min(i,j)^2$ in row $i$ and column $j$, as a formula in $n$; then $D_5$. $$D_n=\begin{vmatrix}1&1&1&\cdots&1\\1&4&4&\cdots&4\\1&4&9&\cdots&9\\\vdots&\vdots&\vdots&\ddots&\vdots\\1&4&9&\cdots&n^2\end{vmatrix}$$`],
        pts: [10, 9],
        answer: [R`(1) $120$`, R`(2) $D_n=1\cdot3\cdot5\cdots(2n-1)$, the product of the first $n$ odd numbers; $D_5=945$`],
        sol: R`**(1)** The first row has two zeros, so expand along it: only its two $2$s (columns 3 and 4) count. The determinant is $2\cdot(-1)^{1+3}\begin{vmatrix}-3&0&0\\-1&4&-1\\1&-1&-2\end{vmatrix}+2\cdot(-1)^{1+4}\begin{vmatrix}-3&0&-2\\-1&4&1\\1&-1&3\end{vmatrix}$.

**(1) continued.** The two $3\times3$ determinants are $27$ and $-33$, so it is $2\cdot27-2\cdot(-33)=54+66=120$.

**(2) Rows.** Row $k$ is $(1,4,\dots,(k-1)^2,k^2,k^2,\dots,k^2)$. Working from the bottom row up, replace each row $R_k$ by $R_k-R_{k-1}$, for $k=n,\dots,2$; adding a multiple of another row doesn't change the determinant.

**(2) Triangle.** Rows $k$ and $k-1$ agree in their first $k-1$ entries, and from column $k$ on they differ by $k^2-(k-1)^2=2k-1$. What is left is upper triangular, with $1,3,5,\dots,2n-1$ down its diagonal, so $D_n=1\cdot3\cdot5\cdots(2n-1)$. For $n=5$: $1\cdot3\cdot5\cdot7\cdot9=945$.`,
      },
    ],
  },
  {
    id: 'lx1', title: 'Mock Christmas Exam 3 (quiz style)', minutes: 60, added: DEC18, focus: FOCUS, calc: true,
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
    id: 'lx2', title: 'Mock Christmas Exam 4 (quiz style)', minutes: 60, added: DEC18, focus: FOCUS, calc: true,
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
