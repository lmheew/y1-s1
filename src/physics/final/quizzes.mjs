// The Quizzes tab's practice sets on the final page: new problems in the format of the exercise day of Lecture 47
// (a warm-up, Problem 0, then longer problems with parts 1-1, 1-2 …), on oscillations, waves and sound (Chapters 15–17).
// Set A practises the same skills with new set-ups; Set B goes after the common slips and a step further. They are
// original problems, not taken from the class sheet. Checked numerically in verify_sets.py (next to this file).
//
// Shaped like ../quizzes.mjs (the midterm's): a problem has no, topic, stem, fig, parts, labels, answer and sol.
const R = String.raw;
const FOCUS_A = R`New problems in the format of the exercise days: a warm-up (Problem 0), then longer problems on oscillations, waves and sound, with new set-ups for the same skills. Work on paper without notes or a calculator, then open each answer.`;
const FOCUS_B = R`New problems in the same format that go after the common slips (the sign of a damping exponent, $f$ for $\omega$, beats at half the rate, even harmonics in a closed tube) and take each idea a step further. Work on paper without notes or a calculator, then open each answer.`;
const WARMUP = 'Warm-up: SHM, waves, harmonics · Ch. 15–17';

export const sets = [
  // =====================================================================================================================
  {
    id: 'fa', seg: 'Set A', title: 'Practice Set A', sub: 'New problems · Chapters 15–17', added: '2026-12-16', focus: FOCUS_A,
    problems: [
      {
        no: '0', topic: WARMUP,
        parts: [
          R`A block moves as $x=0.040\cos\!\left(5\pi t+\frac{\pi}{4}\right)$ (SI units). Give its amplitude, angular frequency, frequency, period and phase constant.`,
          R`Find the block's largest speed and largest acceleration.`,
          R`In simple harmonic motion, where is the speed largest, and where is the acceleration largest in size?`,
          R`A wave on a string is $y=0.020\sin(4\pi x-60\pi t)$ (SI units). Find $k$, $\omega$, $\lambda$, $f$ and $v$.`,
          R`Which way does this wave travel? Write the wave that differs from it only in its direction.`,
          R`Find the largest transverse speed of an element of that string.`,
          R`Write $\sin A-\sin B$ as a product.`,
          R`Write $\cos A-\cos B$ as a product.`,
          R`A string $1.2$ m long is fixed at both ends, and waves travel along it at $96$ m/s. Find the wavelength and frequency of its second harmonic.`,
          R`A tube is $0.85$ m long; take $v=340$ m/s. Find its fundamental frequency when it is open at both ends, and when it is closed at one end.`,
          R`Which harmonics can a tube closed at one end produce, and why?`,
          R`How many displacement nodes and antinodes does a tube closed at one end have in its fifth harmonic?`,
        ],
        answer: [
          R`$x_m=0.040$ m, $\ \omega=5\pi$ rad/s, $\ f=2.5$ Hz, $\ T=0.40$ s, $\ \phi=\frac{\pi}{4}$ rad`,
          R`$v_\text{max}=0.2\pi\approx0.63$ m/s; $\ a_\text{max}=\pi^2\approx9.9$ m/s²`,
          R`The speed at $x=0$; the acceleration at $x=\pm x_m$`,
          R`$k=4\pi$ rad/m, $\ \omega=60\pi$ rad/s, $\ \lambda=0.50$ m, $\ f=30$ Hz, $\ v=15$ m/s`,
          R`Toward $+x$; $\ y=0.020\sin(4\pi x+60\pi t)$`,
          R`$u_\text{max}=\omega y_m=1.2\pi\approx3.8$ m/s`,
          R`$\sin A-\sin B=2\cos\frac{A+B}{2}\sin\frac{A-B}{2}$`,
          R`$\cos A-\cos B=-2\sin\frac{A+B}{2}\sin\frac{A-B}{2}$`,
          R`$\lambda=1.2$ m, $\ f=80$ Hz`,
          R`$200$ Hz open; $\ 100$ Hz closed at one end`,
          R`Only the odd ones, $n=1,3,5,\dots$`,
          R`Three nodes and three antinodes`,
        ],
        sol: R`**0-1** Read it off $x_m\cos(\omega t+\phi)$: $x_m=0.040$ m, $\omega=5\pi$ rad/s and $\phi=\frac{\pi}{4}$ rad. Then $f=\frac{\omega}{2\pi}=2.5$ Hz and $T=\frac{1}{f}=0.40$ s.

**0-2** $v_\text{max}=\omega x_m=5\pi(0.040)=0.2\pi\approx0.63$ m/s and $a_\text{max}=\omega^2x_m=25\pi^2(0.040)=\pi^2\approx9.9$ m/s².

**0-3** $|v|=\omega\sqrt{x_m^2-x^2}$ is largest at $x=0$, the middle. $|a|=\omega^2|x|$ is largest at the turning points $x=\pm x_m$, where the block stops.

**0-4** Read off $y_m\sin(kx-\omega t)$: $k=4\pi$ rad/m and $\omega=60\pi$ rad/s.
- $\lambda=\frac{2\pi}{k}=0.50$ m and $f=\frac{\omega}{2\pi}=30$ Hz.
- $v=\frac{\omega}{k}=\frac{60\pi}{4\pi}=15$ m/s, the same as $\lambda f$.

**0-5** $kx-\omega t$ with a minus sign travels toward $+x$. Flip the sign of the time term: $y=0.020\sin(4\pi x+60\pi t)$ travels toward $-x$.

**0-6** $u=\frac{\partial y}{\partial t}=-\omega y_m\cos(kx-\omega t)$, at most $\omega y_m=60\pi(0.020)=1.2\pi\approx3.8$ m/s. This is not the wave speed, $15$ m/s.

**0-7** With $A=P+Q$, $B=P-Q$: $\sin(P+Q)-\sin(P-Q)=2\cos P\sin Q$, where $P=\frac{A+B}{2}$ and $Q=\frac{A-B}{2}$.

**0-8** In the same way, $\cos(P+Q)-\cos(P-Q)=-2\sin P\sin Q$. Mind the minus sign.

**0-9** $L=n\frac{\lambda}{2}$ with $n=2$: $\lambda=L=1.2$ m, and $f=\frac{v}{\lambda}=\frac{96}{1.2}=80$ Hz.

**0-10** Open: $f_1=\frac{v}{2L}=\frac{340}{1.7}=200$ Hz. Closed at one end: $f_1=\frac{v}{4L}=\frac{340}{3.4}=100$ Hz, half as much.

**0-11** The closed end is a displacement node and the open end an antinode, so the tube holds an odd number of quarter wavelengths: $L=n\frac{\lambda}{4}$ with $n$ odd. The even harmonics are missing.

**0-12** $n=5$: $L=\frac{5\lambda}{4}$, five quarter wavelengths from the node at the closed end to the antinode at the open end, alternating N, A, N, A, N, A. That is three nodes (one at the closed end) and three antinodes (one at the open end).`,
      },
      {
        no: '1', topic: 'A block on a spring: phase and energy · Ch. 15',
        stem: R`A block of mass $m=0.50$ kg on a spring of spring constant $k=50$ N/m slides on a frictionless floor. At $t=0$ it is at $x=0.030$ m and moving with $v=-0.40$ m/s. Its motion is $x(t)=x_m\cos(\omega t+\phi)$.`,
        parts: [
          R`Find $\omega$ and the period $T$.`,
          R`Use $x(0)$ and $v(0)$ to find $x_m$ and $\phi$.`,
          R`Find the largest speed of the block, and where it has it.`,
          R`Find the mechanical energy, and the kinetic and potential energies at $t=0$.`,
          R`At which positions are the kinetic and potential energies equal?`,
        ],
        answer: [
          R`$\omega=10$ rad/s, $\ T=\frac{\pi}{5}\approx0.63$ s`,
          R`$x_m=0.050$ m; $\ \phi=\tan^{-1}\frac{4}{3}\approx0.93$ rad ($53^\circ$)`,
          R`$0.50$ m/s, at $x=0$`,
          R`$E=0.0625$ J; $\ K=0.040$ J and $U=0.0225$ J at $t=0$`,
          R`$x=\pm\frac{x_m}{\sqrt{2}}\approx\pm0.035$ m`,
        ],
        sol: R`**1-1** $\omega=\sqrt{\frac{k}{m}}=\sqrt{\frac{50}{0.50}}=10$ rad/s and $T=\frac{2\pi}{\omega}=\frac{\pi}{5}\approx0.63$ s.

**1-2** At $t=0$:
- $x(0)=x_m\cos\phi=0.030$
- $v(0)=-\omega x_m\sin\phi=-0.40$, so $x_m\sin\phi=0.040$

Square and add: $x_m^2=0.030^2+0.040^2=0.0025$, so $x_m=0.050$ m. Divide: $\tan\phi=\frac{0.040}{0.030}=\frac{4}{3}$. Both $\cos\phi$ and $\sin\phi$ are positive, so $\phi$ is in the first quadrant: $\phi\approx0.93$ rad, about $53^\circ$.

**1-3** $v_\text{max}=\omega x_m=10(0.050)=0.50$ m/s, as it passes $x=0$.

**1-4** $E=\frac{1}{2}kx_m^2=\frac{1}{2}(50)(0.0025)=0.0625$ J. At $t=0$: $U=\frac{1}{2}(50)(0.030)^2=0.0225$ J and $K=\frac{1}{2}(0.50)(0.40)^2=0.040$ J, which add to $E$.

**1-5** $K=U$ means $U=\frac{E}{2}$: $\frac{1}{2}kx^2=\frac{1}{4}kx_m^2$, so $x=\pm\frac{x_m}{\sqrt{2}}=\pm\frac{0.050}{\sqrt{2}}\approx\pm0.035$ m.`,
      },
      {
        no: '2', topic: 'Damped oscillation · Ch. 15',
        stem: R`A block of mass $m=0.20$ kg on a spring with $k=80$ N/m also feels a damping force $-bv$, with $b=0.16$ kg/s. Its displacement is $x(t)=x_me^{-bt/2m}\cos(\omega't+\phi)$.`,
        parts: [
          R`Write the equation of motion.`,
          R`Find $\omega'$, and compare it with the undamped $\omega_0$.`,
          R`How long does the amplitude take to fall to half?`,
          R`The mechanical energy is close to $E\approx\frac{1}{2}kx_m^2e^{-bt/m}$. How long does $E$ take to fall to half?`,
          R`Up to what value of $b$ would the block still oscillate?`,
        ],
        answer: [
          R`$m\frac{d^2x}{dt^2}+b\frac{dx}{dt}+kx=0$`,
          R`$\omega'=\sqrt{399.84}\approx20.0$ rad/s, only $0.02\%$ below $\omega_0=20$ rad/s`,
          R`$t=\frac{2m}{b}\ln2=2.5\ln2\approx1.7$ s`,
          R`$t=\frac{m}{b}\ln2=1.25\ln2\approx0.87$ s`,
          R`$b<2\sqrt{mk}=8.0$ kg/s`,
        ],
        sol: R`**2-1** The spring force $-kx$ and the damping force $-b\frac{dx}{dt}$: $m\frac{d^2x}{dt^2}=-kx-b\frac{dx}{dt}$.

**2-2** $\omega'=\sqrt{\frac{k}{m}-\frac{b^2}{4m^2}}$ with $\frac{k}{m}=400$ and $\frac{b^2}{4m^2}=\frac{0.0256}{0.16}=0.16$: $\omega'=\sqrt{399.84}\approx19.996$ rad/s. Light damping barely changes the frequency; it mostly shrinks the amplitude.

**2-3** The amplitude is $x_me^{-bt/2m}$. Half when $\frac{bt}{2m}=\ln2$: $t=\frac{2(0.20)}{0.16}\ln2=2.5\ln2\approx1.7$ s.

**2-4** $e^{-bt/m}=\frac{1}{2}$ when $t=\frac{m}{b}\ln2=1.25\ln2\approx0.87$ s: half the time of 2-3, because the energy goes as the amplitude squared.

**2-5** $\omega'$ is real only while $\frac{b^2}{4m^2}<\frac{k}{m}$, that is $b<2\sqrt{mk}=2\sqrt{16}=8.0$ kg/s. Beyond that the block creeps back to $x=0$ without swinging past it.`,
      },
      {
        no: '3', topic: 'Forced oscillation and resonance · Ch. 15',
        stem: R`A block of mass $m=2.0$ kg on a spring with $k=200$ N/m, without damping, is driven by $F(t)=F_0\cos\omega_dt$ with $F_0=6.0$ N. In the steady state $x=X\cos\omega_dt$.`,
        parts: [
          R`Write the equation of motion, and find the natural angular frequency $\omega_0$.`,
          R`Derive $X$ in terms of $F_0$, $m$, $\omega_0$ and $\omega_d$.`,
          R`Find $X$ for $\omega_d=5.0$ rad/s and for $\omega_d=20$ rad/s. In each case, does the block move with the force or against it?`,
          R`For which driving angular frequencies is the amplitude $|X|=0.060$ m?`,
          R`What happens when $\omega_d=10$ rad/s?`,
        ],
        answer: [
          R`$m\frac{d^2x}{dt^2}=-kx+F_0\cos\omega_dt$; $\ \omega_0=10$ rad/s`,
          R`$X=\frac{F_0}{m(\omega_0^2-\omega_d^2)}$`,
          R`$X=0.040$ m, with the force; $\ X=-0.010$ m, against it (amplitude $0.010$ m)`,
          R`$\omega_d=5\sqrt{2}\approx7.1$ rad/s or $5\sqrt{6}\approx12$ rad/s`,
          R`Resonance: without damping the amplitude grows without limit`,
        ],
        sol: R`**3-1** The spring and the driving force: $m\frac{d^2x}{dt^2}=-kx+F_0\cos\omega_dt$. $\omega_0=\sqrt{\frac{200}{2.0}}=10$ rad/s.

**3-2** With $x=X\cos\omega_dt$, $\frac{d^2x}{dt^2}=-\omega_d^2X\cos\omega_dt$. Then $-m\omega_d^2X=-kX+F_0$, so $X=\frac{F_0}{k-m\omega_d^2}=\frac{F_0}{m(\omega_0^2-\omega_d^2)}$.

**3-3** $\frac{F_0}{m}=3.0$ m/s².
- $\omega_d=5.0$: $X=\frac{3.0}{100-25}=0.040$ m. Positive: the block moves with the force.
- $\omega_d=20$: $X=\frac{3.0}{100-400}=-0.010$ m. Negative: the block moves against the force, with amplitude $0.010$ m.

**3-4** $|100-\omega_d^2|=\frac{3.0}{0.060}=50$, so $\omega_d^2=50$ or $150$: $\omega_d=5\sqrt{2}\approx7.1$ rad/s (below resonance) or $5\sqrt{6}\approx12$ rad/s (above).

**3-5** $\omega_d=\omega_0$: the denominator is zero, resonance. Each push adds energy in step with the motion, and with no damping nothing limits the amplitude: it keeps growing. Real damping caps it at a large finite value.`,
      },
      {
        no: '4', topic: 'Two blocks in a chain: normal modes · Ch. 15', fig: 'fa-4',
        stem: R`Two blocks of mass $m$ sit on a frictionless floor (Figure A4). Block 1 is joined to a wall by a spring of spring constant $k$, and block 2 to block 1 by a second spring $k$; the other side of block 2 is free. $x_1$ and $x_2$ are the displacements from equilibrium.`,
        parts: [
          R`Write the equations of motion of the two blocks.`,
          R`Try $x_1=A_1\cos(\omega t+\phi)$ and $x_2=A_2\cos(\omega t+\phi)$. What condition must $\omega$ satisfy?`,
          R`Find the two angular frequencies.`,
          R`Find $A_2/A_1$ in each mode, and describe the motion.`,
        ],
        answer: [
          R`$m\frac{d^2x_1}{dt^2}=-kx_1+k(x_2-x_1)$ and $m\frac{d^2x_2}{dt^2}=-k(x_2-x_1)$`,
          R`$(2k-m\omega^2)(k-m\omega^2)-k^2=0$, that is $m^2\omega^4-3km\omega^2+k^2=0$`,
          R`$\omega^2=\frac{3\mp\sqrt{5}}{2}\cdot\frac{k}{m}$: $\ \omega\approx0.62\sqrt{\frac{k}{m}}$ and $\omega\approx1.62\sqrt{\frac{k}{m}}$`,
          R`Slow mode: $\frac{A_2}{A_1}=\frac{1+\sqrt{5}}{2}\approx1.62$, in step; fast mode: $\frac{A_2}{A_1}=\frac{1-\sqrt{5}}{2}\approx-0.62$, opposite`,
        ],
        sol: R`**4-1** Block 1 feels the wall spring, $-kx_1$, and the middle spring, stretched by $x_2-x_1$, which pulls it toward block 2: $+k(x_2-x_1)$. Block 2 feels only the middle spring, $-k(x_2-x_1)$.

**4-2** With $\frac{d^2x_i}{dt^2}=-\omega^2x_i$:
$$\begin{aligned}(2k-m\omega^2)A_1-kA_2&=0\\-kA_1+(k-m\omega^2)A_2&=0\end{aligned}$$
A solution with $A_1,A_2$ not both zero needs the determinant to vanish: $(2k-m\omega^2)(k-m\omega^2)-k^2=0$. Multiplied out, $m^2\omega^4-3km\omega^2+k^2=0$.

**4-3** Solve for $\omega^2$: $\omega^2=\frac{3\mp\sqrt{9-4}}{2}\cdot\frac{k}{m}=\frac{3\mp\sqrt{5}}{2}\cdot\frac{k}{m}$. Since $\frac{3\mp\sqrt{5}}{2}=\left(\frac{\sqrt{5}\mp1}{2}\right)^2$, $\omega=\frac{\sqrt{5}\mp1}{2}\sqrt{\frac{k}{m}}\approx0.62\sqrt{\frac{k}{m}}$ and $1.62\sqrt{\frac{k}{m}}$.

**4-4** From the first equation, $\frac{A_2}{A_1}=\frac{2k-m\omega^2}{k}=2-\frac{3\mp\sqrt{5}}{2}=\frac{1\pm\sqrt{5}}{2}$.
- Slow mode: $\frac{A_2}{A_1}=\frac{1+\sqrt{5}}{2}\approx1.62$. The blocks move the same way, the free block $1.6$ times as far.
- Fast mode: $\frac{A_2}{A_1}=\frac{1-\sqrt{5}}{2}\approx-0.62$. They move opposite ways, block 2 less.`,
      },
      {
        no: '5', topic: 'A traveling wave on a string · Ch. 16',
        stem: R`A wave on a string of linear density $\mu=0.010$ kg/m is $y(x,t)=0.030\sin(2.0\pi x-50\pi t)$ (SI units).`,
        parts: [
          R`Find $k$, $\omega$, $\lambda$, $f$ and $v$.`,
          R`Find the tension in the string.`,
          R`Find the transverse velocity $u(x,t)$ of the string's elements, and its largest value.`,
          R`For the element at $x=0.25$ m, find the displacement and the transverse velocity at $t=0$.`,
          R`Write a wave with half the wavelength, the same amplitude and the same speed, travelling toward $-x$.`,
        ],
        answer: [
          R`$k=2\pi$ rad/m, $\ \omega=50\pi$ rad/s, $\ \lambda=1.0$ m, $\ f=25$ Hz, $\ v=25$ m/s`,
          R`$\tau=\mu v^2\approx6.3$ N`,
          R`$u=-1.5\pi\cos(2.0\pi x-50\pi t)$ m/s; at most $1.5\pi\approx4.7$ m/s`,
          R`$y=0.030$ m (a crest) and $u=0$`,
          R`$y=0.030\sin(4\pi x+100\pi t)$`,
        ],
        sol: R`**5-1** $k=2.0\pi$ rad/m and $\omega=50\pi$ rad/s. So $\lambda=\frac{2\pi}{k}=1.0$ m, $f=\frac{\omega}{2\pi}=25$ Hz and $v=\frac{\omega}{k}=25$ m/s.

**5-2** $v=\sqrt{\frac{\tau}{\mu}}$, so $\tau=\mu v^2=0.010(25)^2=6.25\approx6.3$ N.

**5-3** $u=\frac{\partial y}{\partial t}=0.030(-50\pi)\cos(2.0\pi x-50\pi t)=-1.5\pi\cos(2.0\pi x-50\pi t)$ m/s. Its largest size is $\omega y_m=1.5\pi\approx4.7$ m/s.

**5-4** The phase is $2.0\pi(0.25)=\frac{\pi}{2}$: $y=0.030\sin\frac{\pi}{2}=0.030$ m and $u=-1.5\pi\cos\frac{\pi}{2}=0$. The element is at a crest, momentarily at rest.

**5-5** Half the wavelength doubles $k$: $4\pi$ rad/m. The same speed then needs $\omega=vk=100\pi$ rad/s. Toward $-x$, a plus sign: $y=0.030\sin(4\pi x+100\pi t)$.`,
      },
      {
        no: '6', topic: 'Interference of two waves · Ch. 16',
        stem: R`Two waves with the same wavelength and frequency travel together along a string in the same direction: $y_1=y_m\sin(kx-\omega t)$ and $y_2=y_m\sin(kx-\omega t+\phi)$.`,
        parts: [
          R`For $y_m=3.0$ mm and $\phi=\frac{2\pi}{3}$, find the amplitude and the phase constant of the resultant wave.`,
          R`With $y_m=3.0$ mm, which $\phi$ between $0$ and $\pi$ gives a resultant amplitude of $3\sqrt{2}$ mm?`,
          R`Which $\phi$ gives a resultant amplitude of $6.0$ mm, and which gives $0$?`,
          R`Now let the amplitudes differ: $3.0$ mm with phase constant $0$, and $4.0$ mm with phase constant $\frac{\pi}{2}$. Find the resultant amplitude and phase constant with phasors.`,
        ],
        answer: [
          R`$3.0$ mm and $\frac{\pi}{3}$ rad`,
          R`$\phi=\frac{\pi}{2}$`,
          R`$6.0$ mm at $\phi=0$; $\ 0$ at $\phi=\pi$`,
          R`$5.0$ mm and $\tan^{-1}\frac{4}{3}\approx0.93$ rad ($53^\circ$)`,
        ],
        sol: R`**6-1** By the sum-to-product rule, $y_1+y_2=\left[2y_m\cos\frac{\phi}{2}\right]\sin\!\left(kx-\omega t+\frac{\phi}{2}\right)$. With $\phi=\frac{2\pi}{3}$: amplitude $2(3.0)\cos\frac{\pi}{3}=3.0$ mm, phase constant $\frac{\pi}{3}$ rad. Two equal waves a third of a cycle apart add up to one of the same size.

**6-2** $2(3.0)\cos\frac{\phi}{2}=3\sqrt{2}$ gives $\cos\frac{\phi}{2}=\frac{\sqrt{2}}{2}$, so $\frac{\phi}{2}=\frac{\pi}{4}$ and $\phi=\frac{\pi}{2}$.

**6-3** The largest, $2y_m=6.0$ mm, needs $\cos\frac{\phi}{2}=1$: $\phi=0$, fully constructive. Zero needs $\cos\frac{\phi}{2}=0$: $\phi=\pi$, fully destructive.

**6-4** The phasors are at right angles: $(3.0,\ 0)$ and $(0,\ 4.0)$. Their sum $(3.0,\ 4.0)$ has length $\sqrt{9+16}=5.0$ mm and angle $\tan^{-1}\frac{4.0}{3.0}\approx0.93$ rad. The rule $2y_m\cos\frac{\phi}{2}$ holds only for equal amplitudes.`,
      },
      {
        no: '7', topic: 'A standing wave · Ch. 16',
        stem: R`Two waves $y_1=0.020\sin(4\pi x-80\pi t)$ and $y_2=0.020\sin(4\pi x+80\pi t)$ (SI units) travel on a long string.`,
        parts: [
          R`Find their resultant in product form.`,
          R`Find the positions of the nodes and antinodes for $0\le x\le0.50$ m.`,
          R`Find the amplitude of the element at $x=\frac{1}{24}$ m.`,
          R`When, after $t=0$, is the whole string first straight?`,
          R`Draw the string for $0\le x\le0.50$ m at $t=0$ and at $t=\frac{1}{240}$ s.`,
        ],
        answer: [
          R`$y=0.040\sin(4\pi x)\cos(80\pi t)$`,
          R`Nodes at $x=0,\ 0.25,\ 0.50$ m; antinodes at $x=0.125$ and $0.375$ m`,
          R`$0.020$ m`,
          R`$t=\frac{1}{160}$ s $\approx6.3$ ms`,
          R`At $t=0$, $y=0.040\sin4\pi x$; at $t=\frac{1}{240}$ s the same shape at half the height, $0.020\sin4\pi x$`,
        ],
        sol: R`**7-1** $\sin A+\sin B=2\sin\frac{A+B}{2}\cos\frac{A-B}{2}$ with $\frac{A+B}{2}=4\pi x$ and $\frac{A-B}{2}=-80\pi t$: $y=0.040\sin(4\pi x)\cos(80\pi t)$.

**7-2** $\lambda=\frac{2\pi}{4\pi}=0.50$ m.
- Nodes, $\sin4\pi x=0$: $x=0,\ 0.25,\ 0.50$ m, every $\frac{\lambda}{2}$.
- Antinodes, $|\sin4\pi x|=1$: $x=0.125$ and $0.375$ m, halfway between.

**7-3** $0.040\left|\sin\frac{4\pi}{24}\right|=0.040\sin\frac{\pi}{6}=0.020$ m.

**7-4** The string is straight when $\cos80\pi t=0$: first at $80\pi t=\frac{\pi}{2}$, $t=\frac{1}{160}$ s, a quarter period ($T=\frac{1}{40}$ s).

**7-5** At $t=0$, $\cos0=1$: $y=0.040\sin4\pi x$. At $t=\frac{1}{240}$ s, $\cos\frac{\pi}{3}=\frac{1}{2}$: the same shape, half as high. The nodes stay put.

[[fig:fa-7]]`,
      },
      {
        no: '8', topic: 'Harmonics of a stretched string · Ch. 16',
        stem: R`A string of length $L=0.60$ m and linear density $\mu=5.0$ g/m is clamped at both ends under a tension of $\tau=72$ N.`,
        parts: [
          R`Find the speed of waves on the string.`,
          R`What is needed to set up the fundamental mode, and at what frequency?`,
          R`For the third harmonic, find $\lambda$, $f$ and the positions of the nodes, and draw it.`,
          R`The string is driven at $500$ Hz. Which harmonic does it resonate in?`,
          R`What tension would make the fundamental $150$ Hz?`,
        ],
        answer: [
          R`$v=120$ m/s`,
          R`Nodes at both clamps with one loop, $L=\frac{\lambda}{2}$: $\lambda=1.2$ m and $f_1=100$ Hz`,
          R`$\lambda=0.40$ m, $\ f_3=300$ Hz; nodes at $0,\ 0.20,\ 0.40,\ 0.60$ m`,
          R`The fifth`,
          R`$162$ N`,
        ],
        sol: R`**8-1** $\mu=5.0\times10^{-3}$ kg/m, so $v=\sqrt{\frac{\tau}{\mu}}=\sqrt{\frac{72}{0.0050}}=\sqrt{14400}=120$ m/s.

**8-2** The clamps must be nodes, and the simplest pattern is one loop: $L=\frac{\lambda}{2}$, $\lambda=1.2$ m. The string must be driven at $f_1=\frac{v}{2L}=\frac{120}{1.2}=100$ Hz.

**8-3** $n=3$: $\lambda=\frac{2L}{3}=0.40$ m and $f_3=3f_1=300$ Hz. The nodes are every $\frac{\lambda}{2}=0.20$ m.

[[fig:fa-8]]

**8-4** $f_n=nf_1=100n$, and $500=5\times100$: the fifth harmonic.

**8-5** $f_1=\frac{v}{2L}=150$ Hz needs $v=2(0.60)(150)=180$ m/s, so $\tau=\mu v^2=0.0050(180)^2=162$ N.`,
      },
      {
        no: '9', topic: 'Beats and the harmonics of a tube · Ch. 17',
        stem: R`Two tuning forks sound together. At one place their displacements are $s_1=s_m\cos(2\pi\cdot440t)$ and $s_2=s_m\cos(2\pi\cdot444t)$.`,
        parts: [
          R`Write the resultant in product form.`,
          R`What pitch is heard, and how many beats per second?`,
          R`A tube open at both ends has two neighbouring resonances at $340$ Hz and $425$ Hz ($v=340$ m/s). Find its fundamental, its length, and which harmonics these are.`,
          R`One end of the tube is now closed. Find its three lowest resonant frequencies.`,
        ],
        answer: [
          R`$s=\left[2s_m\cos(4\pi t)\right]\cos(2\pi\cdot442t)$`,
          R`$442$ Hz, with $4$ beats per second`,
          R`$f_1=85$ Hz, $\ L=2.0$ m; the 4th and 5th harmonics`,
          R`$42.5$, $127.5$ and $212.5$ Hz`,
        ],
        sol: R`**9-1** $\cos A+\cos B=2\cos\frac{A+B}{2}\cos\frac{A-B}{2}$ with $\frac{A+B}{2}=2\pi(442)t$ and $\frac{A-B}{2}=2\pi(-2)t$. The cosine is even, so $s=\left[2s_m\cos(4\pi t)\right]\cos(2\pi\cdot442t)$.

**9-2** The fast factor is the pitch heard: $442$ Hz, the average. The slow amplitude $2s_m|\cos4\pi t|$ peaks twice per cycle of $\cos4\pi t$ ($2$ Hz), so there are $4$ beats per second, $444-440$.

**9-3** An open tube has every harmonic, $f_n=nf_1$, so neighbours differ by $f_1$: $f_1=425-340=85$ Hz. Then $L=\frac{v}{2f_1}=\frac{340}{170}=2.0$ m, and $340=4\times85$, $425=5\times85$.

**9-4** Closed at one end: $f_1=\frac{v}{4L}=\frac{340}{8.0}=42.5$ Hz, and only odd harmonics: $42.5$, $127.5$ and $212.5$ Hz.`,
      },
      {
        no: '10', topic: 'Pressure and displacement amplitudes · Ch. 17',
        stem: R`A sound wave in air is $s(x,t)=s_m\cos(kx-\omega t)$. The pressure change is $\Delta p=-B\frac{\partial s}{\partial x}$, with bulk modulus $B=\rho v^2$.`,
        parts: [
          R`Show that $\Delta p=\Delta p_m\sin(kx-\omega t)$ with $\Delta p_m=v\rho\omega s_m$.`,
          R`Is the pressure change largest where the displacement is largest, or where it is zero?`,
          R`A $500$ Hz sound has $\Delta p_m=1.0$ Pa in air with $\rho=1.2$ kg/m³ and $v=340$ m/s. Find $s_m$.`,
          R`Find $s_m$ for the same $\Delta p_m$ at $2000$ Hz.`,
        ],
        answer: [
          R`$\Delta p=Bks_m\sin(kx-\omega t)$ and $Bk=\rho v^2\cdot\frac{\omega}{v}=v\rho\omega$`,
          R`Where the displacement is zero`,
          R`$s_m\approx7.8\times10^{-7}$ m`,
          R`$s_m\approx2.0\times10^{-7}$ m, a quarter as much`,
        ],
        sol: R`**10-1** $\frac{\partial s}{\partial x}=-ks_m\sin(kx-\omega t)$, so $\Delta p=Bks_m\sin(kx-\omega t)$. With $B=\rho v^2$ and $k=\frac{\omega}{v}$, $Bk=\rho v\omega$: $\Delta p_m=v\rho\omega s_m$.

**10-2** $s$ goes as $\cos$ and $\Delta p$ as $\sin$, a quarter wavelength apart. Where $s=0$, the air on the two sides moves toward each other (or apart), so the squeeze is largest. Where $s=\pm s_m$, the pressure change is zero.

**10-3** $\omega=2\pi(500)=1000\pi$ rad/s. $s_m=\frac{\Delta p_m}{v\rho\omega}=\frac{1.0}{(340)(1.2)(1000\pi)}=\frac{1.0}{1.28\times10^6}\approx7.8\times10^{-7}$ m.

**10-4** $s_m\propto\frac{1}{\omega}$ at a fixed $\Delta p_m$: four times the frequency, a quarter of the displacement, $\approx2.0\times10^{-7}$ m.`,
      },
    ],
  },
  // =====================================================================================================================
  {
    id: 'fb', seg: 'Set B', title: 'Practice Set B', sub: 'New problems · Chapters 15–17', added: '2026-12-16', focus: FOCUS_B,
    problems: [
      {
        no: '0', topic: WARMUP,
        parts: [
          R`Write $x=0.10\sin(2\pi t)$ in the form $x_m\cos(\omega t+\phi)$. What is $\phi$?`,
          R`A block on a spring has a period of $0.50$ s. What is the period with four times the mass?`,
          R`The amplitude of a block on a spring is doubled. What happens to the period, the largest speed and the mechanical energy?`,
          R`At $x=\frac{x_m}{2}$, what fraction of the mechanical energy is kinetic?`,
          R`A wave is $y=0.05\sin(3x+12t)$ (SI units). Find its direction, speed and wavelength.`,
          R`Is the transverse speed of a string element the same as the wave speed? Explain.`,
          R`The tension in a string is made four times larger. What happens to the wave speed?`,
          R`Two waves of equal amplitude $y_m$ travel together a quarter cycle apart ($\phi=\frac{\pi}{2}$). Find the resultant amplitude.`,
          R`In a standing wave, how far apart are neighbouring nodes, and how far is a node from the nearest antinode?`,
          R`A tube closed at one end has a fundamental of $120$ Hz. What is the next frequency it resonates at?`,
          R`The second harmonic of a tube open at both ends is $400$ Hz. Find its first and third harmonics.`,
          R`Sounds of $500$ Hz and $497$ Hz are heard together. Find the beat frequency.`,
        ],
        answer: [
          R`$x=0.10\cos\!\left(2\pi t-\frac{\pi}{2}\right)$, $\ \phi=-\frac{\pi}{2}$`,
          R`$1.0$ s`,
          R`The period stays the same; the largest speed doubles; the energy becomes four times as large`,
          R`$\frac{3}{4}$`,
          R`Toward $-x$, at $4.0$ m/s; $\ \lambda=\frac{2\pi}{3}\approx2.1$ m`,
          R`No: $v=\frac{\omega}{k}$ is fixed by the string, while $u=\frac{\partial y}{\partial t}$ changes all the time, up to $\omega y_m$`,
          R`It doubles`,
          R`$\sqrt{2}\,y_m$`,
          R`$\frac{\lambda}{2}$; $\ \frac{\lambda}{4}$`,
          R`$360$ Hz`,
          R`$200$ Hz and $600$ Hz`,
          R`$3$ Hz`,
        ],
        sol: R`**0-1** $\sin\theta=\cos\!\left(\theta-\frac{\pi}{2}\right)$, so $x=0.10\cos\!\left(2\pi t-\frac{\pi}{2}\right)$ and $\phi=-\frac{\pi}{2}$.

**0-2** $T=2\pi\sqrt{\frac{m}{k}}$ goes as $\sqrt{m}$: four times the mass, twice the period, $1.0$ s.

**0-3** $T$ doesn't depend on the amplitude. $v_\text{max}=\omega x_m$ doubles, and $E=\frac{1}{2}kx_m^2$ grows four times.

**0-4** $U=\frac{1}{2}k\left(\frac{x_m}{2}\right)^2=\frac{1}{4}E$, so $K=E-U=\frac{3}{4}E$. Halfway out, three quarters of the energy is still kinetic.

**0-5** $kx+\omega t$ with a plus sign travels toward $-x$. $v=\frac{\omega}{k}=\frac{12}{3}=4.0$ m/s and $\lambda=\frac{2\pi}{3}\approx2.1$ m.

**0-6** No. The wave speed $v=\frac{\omega}{k}=\sqrt{\frac{\tau}{\mu}}$ is how fast the shape moves along the string. The element moves across, with $u=-\omega y_m\cos(kx-\omega t)$, which changes with time and is at most $\omega y_m$.

**0-7** $v=\sqrt{\frac{\tau}{\mu}}$: four times the tension, twice the speed.

**0-8** $2y_m\cos\frac{\phi}{2}=2y_m\cos\frac{\pi}{4}=\sqrt{2}\,y_m$, not $2y_m$.

**0-9** Nodes are where $\sin kx=0$, every $\frac{\lambda}{2}$; an antinode sits halfway between two nodes, $\frac{\lambda}{4}$ from each.

**0-10** Only odd harmonics: the next is $3\times120=360$ Hz, not $240$ Hz.

**0-11** An open tube has every harmonic: $f_1=\frac{400}{2}=200$ Hz and $f_3=600$ Hz.

**0-12** $f_\text{beat}=f_1-f_2=3$ Hz, not $1.5$ Hz.`,
      },
      {
        no: '1', topic: 'A block on a vertical spring · Ch. 15', fig: 'fb-1',
        stem: R`A block of mass $m=0.40$ kg hangs from a vertical spring with $k=40$ N/m (Figure B1); take $g=9.8$ m/s². It is pulled $0.050$ m below its equilibrium position and released from rest at $t=0$. Let $y$ be its displacement from equilibrium, measured downward.`,
        parts: [
          R`How far is the spring stretched when the block hangs at equilibrium?`,
          R`Show that $m\frac{d^2y}{dt^2}=-ky$, and find $\omega$ and $T$.`,
          R`Write $y(t)$.`,
          R`Find the largest speed and the largest acceleration, and where they occur.`,
          R`When does the block first pass the equilibrium position, and with what velocity?`,
        ],
        answer: [
          R`$\frac{mg}{k}=0.098$ m`,
          R`The weight cancels the stretch $\frac{mg}{k}$; $\ \omega=10$ rad/s, $\ T=\frac{\pi}{5}\approx0.63$ s`,
          R`$y=0.050\cos(10t)$ m`,
          R`$0.50$ m/s at equilibrium; $\ 5.0$ m/s² at the two ends`,
          R`$t=\frac{\pi}{20}\approx0.16$ s, moving up at $0.50$ m/s`,
        ],
        sol: R`**1-1** At equilibrium the spring holds the weight: $kd=mg$, so $d=\frac{(0.40)(9.8)}{40}=0.098$ m.

**1-2** At displacement $y$ below equilibrium the spring is stretched by $d+y$. Downward forces: $mg-k(d+y)=mg-kd-ky=-ky$, since $kd=mg$. So $m\frac{d^2y}{dt^2}=-ky$: the same motion as on a level floor, about the new equilibrium. $\omega=\sqrt{\frac{40}{0.40}}=10$ rad/s and $T=\frac{2\pi}{10}=\frac{\pi}{5}\approx0.63$ s.

**1-3** It starts at rest at $y=+0.050$ m, a turning point: $y_m=0.050$ m and $\phi=0$, so $y=0.050\cos(10t)$ m.

**1-4** $v_\text{max}=\omega y_m=0.50$ m/s, at the equilibrium position. $a_\text{max}=\omega^2y_m=5.0$ m/s², at the lowest and highest points.

**1-5** $\cos(10t)=0$ first at $10t=\frac{\pi}{2}$: $t=\frac{\pi}{20}\approx0.16$ s, a quarter period. Then $\frac{dy}{dt}=-0.50\sin\frac{\pi}{2}=-0.50$ m/s: $0.50$ m/s upward, since $y$ is measured downward.`,
      },
      {
        no: '2', topic: 'Damping: the sign of the exponent, and energy · Ch. 15',
        stem: R`A damped block ($m=0.25$ kg, $k=100$ N/m, $b=0.50$ kg/s) moves as $x(t)=x_me^{-t/\tau_d}\cos\omega't$, where $\tau_d$ is a positive time.`,
        parts: [
          R`Put $x(t)$ into the equation of motion to find $\tau_d$ and $\omega'$.`,
          R`What fraction of the amplitude is left after $3.0$ s?`,
          R`What fraction of the mechanical energy is left after $3.0$ s?`,
          R`For which value of $b$ would the block just stop oscillating (critical damping)?`,
          R`A student writes $x=x_me^{+bt/2m}\cos\omega't$. What is wrong with it?`,
        ],
        answer: [
          R`$\tau_d=\frac{2m}{b}=1.0$ s; $\ \omega'=\sqrt{399}\approx20$ rad/s`,
          R`$e^{-3}\approx0.050$`,
          R`$e^{-6}\approx0.0025$`,
          R`$b=2\sqrt{mk}=10$ kg/s`,
          R`The amplitude would grow; damping takes energy away, so the exponent must be negative`,
        ],
        sol: R`**2-1** Substitute as in Module 15-5: the $\sin\omega't$ terms of $m\ddot{x}+b\dot{x}+kx=0$ cancel only if $\frac{2m}{\tau_d}=b$, so $\tau_d=\frac{2m}{b}=\frac{0.50}{0.50}=1.0$ s. The $\cos\omega't$ terms then give $\omega'^2=\frac{k}{m}-\frac{1}{\tau_d^2}=400-1=399$: $\omega'\approx19.97$ rad/s.

**2-2** $e^{-3.0/1.0}=e^{-3}\approx0.050$: about $5\%$ of the starting amplitude.

**2-3** The energy goes as the amplitude squared: $\left(e^{-3}\right)^2=e^{-6}\approx0.0025$, a quarter of a percent. Not $e^{-3}$.

**2-4** Oscillation needs $\frac{k}{m}>\frac{b^2}{4m^2}$; it stops at $b=2\sqrt{mk}=2\sqrt{25}=10$ kg/s.

**2-5** With $+\frac{bt}{2m}$ the amplitude grows without limit, so the block would gain energy. The damping force $-bv$ always opposes the motion and takes energy away, so the exponent must be $-\frac{bt}{2m}$ (or $+\frac{t}{\tau}$ with a negative $\tau=-\frac{2m}{b}$).`,
      },
      {
        no: '3', topic: 'Driving above and below resonance · Ch. 15',
        stem: R`A block of mass $m=0.50$ kg on a spring with $k=32$ N/m, without damping, is driven by $F=F_0\cos\omega_dt$ with $F_0=0.40$ N. In the steady state $x=X\cos\omega_dt$.`,
        parts: [
          R`Find the natural angular frequency $\omega_0$ and the natural frequency $f_0$.`,
          R`Find the static stretch $\frac{F_0}{k}$, and $X$ for $\omega_d=4.0$ rad/s.`,
          R`Find $X$ for $\omega_d=16$ rad/s. Does the block move with the force or against it?`,
          R`A student says that driving at twice the natural frequency gives twice the amplitude. Check it.`,
          R`Write $|X|$ in terms of $r=\frac{\omega_d}{\omega_0}$, and find the $\omega_d$ above resonance where $|X|$ equals the static stretch again.`,
        ],
        answer: [
          R`$\omega_0=8.0$ rad/s, $\ f_0=\frac{4}{\pi}\approx1.3$ Hz`,
          R`$\frac{F_0}{k}=0.0125$ m; $\ X=\frac{1}{60}\approx0.017$ m`,
          R`$X=-\frac{1}{240}\approx-0.0042$ m: against the force`,
          R`Wrong: $X=-\frac{F_0}{3k}$, a third of the static stretch, against the force`,
          R`$|X|=\frac{F_0/k}{|1-r^2|}$; $\ r=\sqrt{2}$, $\ \omega_d=8\sqrt{2}\approx11$ rad/s`,
        ],
        sol: R`**3-1** $\omega_0=\sqrt{\frac{32}{0.50}}=8.0$ rad/s and $f_0=\frac{\omega_0}{2\pi}=\frac{4}{\pi}\approx1.3$ Hz.

**3-2** $\frac{F_0}{k}=\frac{0.40}{32}=0.0125$ m. $X=\frac{F_0}{m(\omega_0^2-\omega_d^2)}=\frac{0.40}{0.50(64-16)}=\frac{1}{60}\approx0.017$ m, larger than the static stretch.

**3-3** $X=\frac{0.40}{0.50(64-256)}=-\frac{1}{240}\approx-0.0042$ m. Negative: the block moves against the force, with amplitude $0.0042$ m.

**3-4** At $\omega_d=2\omega_0$: $X=\frac{F_0}{m(\omega_0^2-4\omega_0^2)}=-\frac{F_0}{3m\omega_0^2}=-\frac{F_0}{3k}$. Far above resonance the block barely follows: a third of the static stretch, not twice anything.

**3-5** $X=\frac{F_0}{k(1-r^2)}$, so $|X|=\frac{F_0/k}{|1-r^2|}$. Above resonance $|X|=\frac{F_0}{k}$ when $r^2-1=1$: $r=\sqrt{2}$, $\omega_d=8\sqrt{2}\approx11$ rad/s.`,
      },
      {
        no: '4', topic: 'Coupled blocks: modes and the swapping of energy · Ch. 15', fig: 'fb-4',
        stem: R`Two blocks of mass $m=0.20$ kg sit between two walls on a frictionless floor (Figure B4), each joined to its wall by a spring with $k=20$ N/m and to each other by a weaker spring with $k_c=2.1$ N/m.`,
        parts: [
          R`Find the two normal-mode angular frequencies and $\frac{A_2}{A_1}$ in each.`,
          R`Why does the coupling spring not affect the slower mode?`,
          R`At $t=0$ block 1 is pulled to $x_1=A$ while block 2 is held at $x_2=0$; both are released from rest. Write $x_1$ and $x_2$ as sums of the two modes.`,
          R`Write $x_1$ as a product, and find when block 1 first stops swinging.`,
        ],
        answer: [
          R`$\omega_1=\sqrt{\frac{k}{m}}=10$ rad/s with $\frac{A_2}{A_1}=1$; $\ \omega_2=\sqrt{\frac{k+2k_c}{m}}=11$ rad/s with $\frac{A_2}{A_1}=-1$`,
          R`In that mode the blocks move together, so the coupling spring is never stretched`,
          R`$x_1=\frac{A}{2}(\cos10t+\cos11t)$, $\ x_2=\frac{A}{2}(\cos10t-\cos11t)$`,
          R`$x_1=A\cos(0.5t)\cos(10.5t)$; it stops swinging at $t=\pi\approx3.1$ s, when block 2 swings with amplitude $A$`,
        ],
        sol: R`**4-1** The equations are $m\ddot{x}_1=-kx_1+k_c(x_2-x_1)$ and $m\ddot{x}_2=-k_c(x_2-x_1)-kx_2$. With $x_i=A_i\cos(\omega t+\phi)$ the determinant condition is $(k+k_c-m\omega^2)^2=k_c^2$.
- $m\omega^2=k$: $\omega_1=\sqrt{\frac{20}{0.20}}=10$ rad/s, with $\frac{A_2}{A_1}=1$.
- $m\omega^2=k+2k_c$: $\omega_2=\sqrt{\frac{24.2}{0.20}}=\sqrt{121}=11$ rad/s, with $\frac{A_2}{A_1}=-1$.

**4-2** With $x_1=x_2$ the coupling spring keeps its length and pushes on nothing, so each block feels only its own spring $k$.

**4-3** Any motion is a sum of the modes. At $t=0$ we need $x_1=A$, $x_2=0$ and no velocity: half of each mode, $\frac{A}{2}$ in step plus $\frac{A}{2}$ in opposition.
- $x_1=\frac{A}{2}\cos10t+\frac{A}{2}\cos11t$
- $x_2=\frac{A}{2}\cos10t-\frac{A}{2}\cos11t$

**4-4** By the sum-to-product rule, $x_1=A\cos(0.5t)\cos(10.5t)$: a fast swing whose amplitude $A|\cos0.5t|$ drifts slowly, like beats. It is first zero at $0.5t=\frac{\pi}{2}$, $t=\pi\approx3.1$ s. Then $x_2=A\sin(0.5t)\sin(10.5t)$ has amplitude $A$: the energy has moved to block 2, and it comes back after another $\pi$ s.`,
      },
      {
        no: '5', topic: 'Reading a wave: phase constant and speeds · Ch. 16',
        stem: R`A wave on a string is $y(x,t)=y_m\sin(kx-\omega t+\phi)$ with $y_m=4.0$ mm, $\lambda=0.40$ m and $v=8.0$ m/s. At $x=0$ and $t=0$ the element is at $y=+2.0$ mm and moving down (toward $-y$).`,
        parts: [
          R`Find $k$, $f$ and $\omega$.`,
          R`Find $\phi$.`,
          R`Find the element's transverse velocity at $x=0$, $t=0$.`,
          R`Find the largest transverse speed, and compare it with the wave speed.`,
          R`The tension is $3.2$ N. Find the linear density of the string.`,
        ],
        answer: [
          R`$k=5\pi$ rad/m, $\ f=20$ Hz, $\ \omega=40\pi$ rad/s`,
          R`$\phi=\frac{\pi}{6}$`,
          R`$u=-0.08\sqrt{3}\pi\approx-0.44$ m/s`,
          R`$\omega y_m=0.16\pi\approx0.50$ m/s, much less than $v=8.0$ m/s`,
          R`$\mu=0.050$ kg/m`,
        ],
        sol: R`**5-1** $k=\frac{2\pi}{0.40}=5\pi$ rad/m, $f=\frac{v}{\lambda}=\frac{8.0}{0.40}=20$ Hz and $\omega=2\pi f=40\pi$ rad/s.

**5-2** $y(0,0)=4.0\sin\phi=2.0$, so $\sin\phi=\frac{1}{2}$: $\phi=\frac{\pi}{6}$ or $\frac{5\pi}{6}$. The sign of the velocity decides.
- $u(0,0)=\frac{\partial y}{\partial t}=-\omega y_m\cos\phi$.
- Moving down means $u<0$, so $\cos\phi>0$: $\phi=\frac{\pi}{6}$.

**5-3** $u=-(40\pi)(0.0040)\cos\frac{\pi}{6}=-0.16\pi\cdot\frac{\sqrt{3}}{2}=-0.08\sqrt{3}\pi\approx-0.44$ m/s.

**5-4** $u_\text{max}=\omega y_m=0.16\pi\approx0.50$ m/s. The wave speed $8.0$ m/s is how fast the pattern moves along; the elements only move across, far more slowly here.

**5-5** $\mu=\frac{\tau}{v^2}=\frac{3.2}{64}=0.050$ kg/m.`,
      },
      {
        no: '6', topic: 'Phasors with unequal amplitudes · Ch. 16',
        stem: R`Two waves with the same wavelength travel together along a string: $y_1$ with amplitude $6.0$ mm and phase constant $0$, and $y_2$ with amplitude $3.0$ mm and phase constant $\phi$.`,
        parts: [
          R`Why can't the resultant amplitude be found as $2y_m\cos\frac{\phi}{2}$ here?`,
          R`For $\phi=\frac{\pi}{3}$, find the resultant amplitude and phase constant.`,
          R`Find the largest and smallest possible resultant amplitudes, and the $\phi$ for each.`,
          R`For which $\phi$ between $0$ and $\pi$ is the resultant amplitude $3\sqrt{5}$ mm?`,
        ],
        answer: [
          R`That rule needs equal amplitudes`,
          R`$3\sqrt{7}\approx7.9$ mm and $\tan^{-1}\frac{\sqrt{3}}{5}\approx0.33$ rad ($19^\circ$)`,
          R`$9.0$ mm at $\phi=0$; $\ 3.0$ mm at $\phi=\pi$`,
          R`$\phi=\frac{\pi}{2}$`,
        ],
        sol: R`**6-1** $\sin A+\sin B$ turns into one product only when both waves have the same amplitude. With different amplitudes, add phasors.

**6-2** Phasor components: $y_1=(6.0,\ 0)$ and $y_2=(3.0\cos60^\circ,\ 3.0\sin60^\circ)=(1.5,\ 1.5\sqrt{3})$. The sum is $(7.5,\ 1.5\sqrt{3})$, of length $\sqrt{56.25+6.75}=\sqrt{63}=3\sqrt{7}\approx7.9$ mm. Its angle is $\tan^{-1}\frac{1.5\sqrt{3}}{7.5}=\tan^{-1}\frac{\sqrt{3}}{5}\approx0.33$ rad.

**6-3** By the law of cosines, $y_m'^2=6.0^2+3.0^2+2(6.0)(3.0)\cos\phi=45+36\cos\phi$. Largest at $\phi=0$: $\sqrt{81}=9.0$ mm. Smallest at $\phi=\pi$: $\sqrt{9}=3.0$ mm. Never zero, since the amplitudes differ.

**6-4** $45+36\cos\phi=45$ gives $\cos\phi=0$: $\phi=\frac{\pi}{2}$. The phasors are at right angles, and $\sqrt{36+9}=3\sqrt{5}$.`,
      },
      {
        no: '7', topic: 'Standing waves on a string: modes and slips · Ch. 16',
        stem: R`A string $1.5$ m long is clamped at both ends, and waves travel along it at $90$ m/s.`,
        parts: [
          R`Find its three lowest resonant frequencies.`,
          R`A student says the second harmonic has $\lambda=\frac{L}{2}$. Find the correct wavelengths of the second and fourth harmonics.`,
          R`Draw the fourth harmonic. How many nodes does it have, counting the ends, and where are they?`,
          R`The string vibrates at $60$ Hz with an amplitude of $6.0$ mm at its antinodes. Write $y(x,t)$ as a standing wave, taking $\cos\omega t$ for the time factor.`,
          R`That standing wave is the sum of two travelling waves. Find their amplitude and speed.`,
        ],
        answer: [
          R`$30$, $60$ and $90$ Hz`,
          R`$\lambda_2=L=1.5$ m and $\lambda_4=\frac{L}{2}=0.75$ m`,
          R`Five nodes: at $0$, $0.375$, $0.75$, $1.125$ and $1.5$ m`,
          R`$y=0.0060\sin\!\left(\frac{4\pi}{3}x\right)\cos(120\pi t)$ (SI units)`,
          R`$3.0$ mm each, at $90$ m/s in opposite directions`,
        ],
        sol: R`**7-1** $f_n=\frac{nv}{2L}=\frac{90n}{3.0}=30n$ Hz: $30$, $60$ and $90$ Hz.

**7-2** $L=n\frac{\lambda}{2}$ gives $\lambda_n=\frac{2L}{n}$: $\lambda_2=L=1.5$ m (two loops, each $\frac{\lambda}{2}$), and $\lambda_4=\frac{L}{2}=0.75$ m. The slip mixes up a loop and a wavelength.

**7-3** Four loops of $\frac{\lambda}{2}=0.375$ m each: nodes every $0.375$ m, five of them with the ends, and four antinodes.

[[fig:fb-7]]

**7-4** $60$ Hz is the second harmonic: $\lambda=1.5$ m, $k=\frac{2\pi}{1.5}=\frac{4\pi}{3}$ rad/m and $\omega=120\pi$ rad/s. The antinodes swing $6.0$ mm, so $y=0.0060\sin\!\left(\frac{4\pi}{3}x\right)\cos(120\pi t)$, with nodes at the clamps.

**7-5** $2y_m\sin kx\cos\omega t$ is the sum of $y_m\sin(kx\mp\omega t)$, so each wave has $y_m=3.0$ mm, half the antinode amplitude, and travels at $90$ m/s, one each way.`,
      },
      {
        no: '8', topic: 'Open and closed tubes · Ch. 17',
        stem: R`Take $v=340$ m/s for the speed of sound.`,
        parts: [
          R`Find the three lowest resonant frequencies of a $0.50$ m tube open at both ends.`,
          R`Find them for the same tube closed at one end.`,
          R`A tube resonates at $255$ Hz and at $425$ Hz, and at no frequency in between. Is it open or closed at one end, and how long is it?`,
          R`A tube closed at one end has its third harmonic at the fundamental of a $0.60$ m open tube. Find its length.`,
          R`Where are the displacement nodes and antinodes of the tube of 8-4 in its third harmonic, measured from the closed end?`,
        ],
        answer: [
          R`$340$, $680$ and $1020$ Hz`,
          R`$170$, $510$ and $850$ Hz`,
          R`Closed at one end, $1.0$ m long`,
          R`$0.90$ m`,
          R`Nodes at $0$ and $0.60$ m; antinodes at $0.30$ m and $0.90$ m`,
        ],
        sol: R`**8-1** $f_n=\frac{nv}{2L}=340n$ Hz: $340$, $680$ and $1020$ Hz.

**8-2** $f_n=\frac{nv}{4L}=170n$ Hz with odd $n$: $170$, $510$ and $850$ Hz.

**8-3** The neighbours differ by $170$ Hz.
- Open: $f_1=170$ Hz, but $255=1.5\times170$ is not a harmonic. Not open.
- Closed: odd harmonics differ by $2f_1$, so $f_1=85$ Hz, and $255=3\times85$, $425=5\times85$. It fits.

So the tube is closed at one end, with $L=\frac{v}{4f_1}=\frac{340}{340}=1.0$ m.

**8-4** The open tube: $f_1=\frac{v}{2(0.60)}$. The closed tube's third harmonic: $\frac{3v}{4L}$. Equal when $4L=3(1.2)$: $L=0.90$ m.

**8-5** $n=3$: $\lambda=\frac{4L}{3}=1.2$ m. A node at the closed end, then alternating every $\frac{\lambda}{4}=0.30$ m: antinode at $0.30$ m, node at $0.60$ m, antinode at $0.90$ m (the open end).`,
      },
      {
        no: '9', topic: 'Tuning with beats · Ch. 17',
        stem: R`A guitar string and a $330$ Hz tuning fork sound together, and $4$ beats per second are heard.`,
        parts: [
          R`What can the frequency of the string be?`,
          R`The string is tightened a little, and the beats slow to $2$ per second. What was its frequency?`,
          R`Write the sum of $s_1=s_m\cos(2\pi\cdot330t)$ and $s_2=s_m\cos(2\pi\cdot326t)$ as a product, and find the time between the loudest moments.`,
          R`A student says the beat frequency is $2$ Hz, because the slow factor is $\cos(2\pi\cdot2t)$. What is wrong?`,
        ],
        answer: [
          R`$326$ Hz or $334$ Hz`,
          R`$326$ Hz`,
          R`$s=\left[2s_m\cos(4\pi t)\right]\cos(2\pi\cdot328t)$; $\ 0.25$ s`,
          R`The loudness peaks twice in each cycle of the slow factor, so there are $4$ beats per second`,
        ],
        sol: R`**9-1** $f_\text{beat}=|f-330|=4$ Hz, so $f=326$ Hz or $334$ Hz.

**9-2** Tightening raises the string's frequency. The beats slowed, so the string came closer to $330$ Hz: it was below, at $326$ Hz (now $328$ Hz). From $334$ Hz the beats would have sped up.

**9-3** By the sum-to-product rule, $s=\left[2s_m\cos(2\pi\cdot2t)\right]\cos(2\pi\cdot328t)=\left[2s_m\cos(4\pi t)\right]\cos(2\pi\cdot328t)$. The loudness peaks where $|\cos4\pi t|=1$, every $\frac{\pi}{4\pi}=0.25$ s.

**9-4** The slow factor $\cos(4\pi t)$ has frequency $2$ Hz, but the ear hears the size of the amplitude: $+1$ and $-1$ are both loud. So the sound swells twice per cycle, $4$ times a second, $f_1-f_2$.`,
      },
      {
        no: '10', topic: 'Sound amplitudes, intensity and level · Ch. 17',
        stem: R`In air with $\rho=1.2$ kg/m³ and $v=340$ m/s, a $1000$ Hz sound has displacement amplitude $s_m=1.0\times10^{-7}$ m. The pressure amplitude is $\Delta p_m=v\rho\omega s_m$.`,
        parts: [
          R`Find $\Delta p_m$.`,
          R`Keeping $\Delta p_m$, the frequency is doubled. Find the new $s_m$.`,
          R`A student puts $f$ in place of $\omega$. What do they get, and by what factor is it wrong?`,
          R`The intensity is $I=\frac{1}{2}\rho v\omega^2s_m^2$. Show that $I=\frac{(\Delta p_m)^2}{2\rho v}$, and find $I$ for this sound.`,
          R`Find its sound level, with $I_0=10^{-12}$ W/m².`,
        ],
        answer: [
          R`$\Delta p_m\approx0.26$ Pa`,
          R`$5.0\times10^{-8}$ m`,
          R`$\approx0.041$ Pa, too small by $2\pi$`,
          R`$I\approx8.1\times10^{-5}$ W/m²`,
          R`$\beta\approx79$ dB`,
        ],
        sol: R`**10-1** $\omega=2\pi(1000)=2000\pi$ rad/s, so $\Delta p_m=(340)(1.2)(2000\pi)(1.0\times10^{-7})=0.0816\pi\approx0.26$ Pa.

**10-2** $s_m=\frac{\Delta p_m}{v\rho\omega}$: twice the $\omega$, half the displacement, $5.0\times10^{-8}$ m.

**10-3** With $f=1000$ in place of $\omega=2000\pi$: $(340)(1.2)(1000)(1.0\times10^{-7})\approx0.041$ Pa, too small by the factor $2\pi$.

**10-4** $\Delta p_m^2=v^2\rho^2\omega^2s_m^2$, so $\frac{\Delta p_m^2}{2\rho v}=\frac{1}{2}\rho v\omega^2s_m^2=I$. Here $I=\frac{(0.0816\pi)^2}{2(1.2)(340)}=\frac{0.0657}{816}\approx8.1\times10^{-5}$ W/m².

**10-5** $\beta=10\log\frac{8.1\times10^{-5}}{10^{-12}}=10\log(8.1\times10^7)=10(7.91)\approx79$ dB.`,
      },
    ],
  },
];
