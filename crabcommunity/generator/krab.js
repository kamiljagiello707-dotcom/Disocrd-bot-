// maskotka: krab w stylu esportowym. krab({snap, blink, bob, look}) → <g> w polu 1000×1000
const C = { k: '#1c0309', d: '#8e0d1c', m: '#e0242c', l: '#ff5a3c', h: '#ffa070', w: '#fff1e2' };
// jeden element: podstawa + cień + światło (przycięte do kształtu) + kontur
let nr = 0; let OBR = null;
const cz = (d, { cien = '', swiatlo = '', blik = '', kreski = '', g = 'gb', kont = 15 } = {}) => { if (OBR) return `<path d="${d}" fill="${OBR[0]}" stroke="${OBR[0]}" stroke-width="${OBR[1]}" stroke-linejoin="round"/>`; const id = `c${nr++}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#${g})"/><g clip-path="url(#${id})">${cien ? `<path d="${cien}" fill="${C.d}"/>` : ''}${swiatlo ? `<path d="${swiatlo}" fill="${C.l}"/>` : ''}${blik ? `<path d="${blik}" fill="${C.h}"/>` : ''}${kreski}</g><path d="${d}" fill="none" stroke="${C.k}" stroke-width="${kont}" stroke-linejoin="round"/>`; };

function polowa({ snap = 0, noga = 0, ramie = 0 }) {
  // nogi (od tyłu)
  const nogi = [
    ['M640 650 C720 610 800 610 858 662 C904 706 930 762 940 838 C906 800 872 762 836 736 C790 704 730 712 668 742 Z', 'M640 700 C740 660 820 680 858 716 C900 758 930 800 940 838 L860 800 L640 780 Z', 'M690 648 C760 622 820 636 856 676 C880 702 898 728 908 752 C872 706 830 668 770 660 C740 656 712 660 690 668 Z', 2.2],
    ['M580 690 C690 676 762 690 806 744 C840 788 850 846 842 916 C818 872 792 832 760 806 C722 776 660 764 580 760 Z', 'M610 760 C700 726 760 750 796 796 C826 834 842 880 842 916 L760 880 L610 830 Z', 'M660 700 C724 694 772 716 802 762 C818 788 826 812 830 838 C806 786 768 742 716 726 C696 720 676 720 660 722 Z', 1.4],
    ['M520 700 C640 722 700 752 724 812 C742 858 736 912 712 970 C706 926 694 888 668 858 C634 822 580 790 520 770 Z', 'M560 790 C640 776 690 806 710 852 C726 892 722 936 712 970 L640 930 L560 850 Z', 'M612 752 C664 756 700 782 716 826 C724 850 724 872 722 892 C710 842 684 800 644 780 C632 774 620 772 612 774 Z', .7],
  ].map(([d, c, s, k]) => `<g transform="rotate(${(noga * k).toFixed(2)} 600 720)">${cz(d, { cien: c, swiatlo: s, kont: 14 })}</g>`).join('');
  // ramię
  const ramie1 = cz('M676 566 C730 520 790 500 838 508 C880 516 902 552 892 594 C880 640 834 662 784 660 C742 658 706 650 676 640 Z', { cien: 'M676 620 C740 640 800 640 846 606 C874 584 886 556 884 520 L930 560 L880 690 L676 690 Z', swiatlo: 'M690 566 C744 526 796 512 836 520 C800 530 756 552 716 590 Z' });
  const ramie2 = cz('M812 470 C846 446 890 450 912 482 C932 516 922 572 890 598 C858 618 818 600 808 560 C802 530 802 498 812 470 Z', { cien: 'M860 600 C896 570 908 520 896 470 L960 480 L940 620 Z', swiatlo: 'M822 480 C840 462 866 460 882 470 C856 482 838 512 836 548 C822 530 818 504 822 480 Z' });
  // szczypce: duży palec + dłoń, mały palec na zawiasie (obrót = kłapanie)
  const palec = `<g transform="rotate(${snap.toFixed(2)} 786 356)">${cz('M806 398 C752 396 700 370 672 322 C644 270 644 204 676 146 C680 186 692 212 710 232 L732 214 L740 262 L768 250 L776 296 C800 320 816 356 806 398 Z', { cien: 'M806 398 C752 384 724 340 712 290 C704 256 708 236 712 232 L800 200 L840 400 Z', swiatlo: 'M672 168 C666 222 672 274 692 314 C706 342 724 360 744 372 C706 360 676 332 662 292 C648 246 654 204 672 168 Z' })}</g>`;
  const dlon = cz('M812 478 C776 462 752 428 756 390 C760 352 792 334 822 306 L800 274 L842 258 L820 216 L856 196 C850 150 820 108 752 66 C848 62 922 112 954 190 C984 272 972 366 926 432 C898 472 852 492 812 478 Z', {
    cien: 'M812 478 C880 462 926 400 930 310 C932 230 906 150 850 100 C826 80 798 70 750 58 L1000 30 L1000 420 L900 520 Z M756 390 C770 440 800 460 830 466 L812 500 L740 460 Z', swiatlo: 'M790 78 C850 98 890 142 906 204 C918 262 910 320 886 366 C894 300 890 240 870 190 C852 148 826 110 790 78 Z M776 392 C778 366 800 348 822 330 C812 362 812 396 826 428 C796 428 778 414 776 392 Z', blik: 'M838 104 C872 130 892 170 900 214 C884 176 862 140 838 104 Z' });
  return `${nogi}<g transform="rotate(${ramie.toFixed(2)} 700 600)">${ramie1}${palec}${dlon}${ramie2}</g>`;
}

function krab(o = {}) { nr = 0; const { snap = 0, snapL = snap, blink = 0, bob = 0, noga = 0, ramie = 0, look = 0, blinkL = blink, blinkP = blink } = o;
  const pancerz = 'M500 452 C560 420 640 396 700 408 L768 402 L752 462 L800 494  L764 560 L804 602 L752 622 C738 690 676 752 596 782 C562 794 530 798 500 798 C470 798 438 794 404 782 C324 752 262 690 248 622 L196 602 L236 560 L200 494 L248 462 L232 402 L300 408 C360 396 440 420 500 452 Z';
  const oko = (s) => { const x = 500 + s * 92; const zam = s > 0 ? blinkP : blinkL; const id = `o${s > 0 ? 1 : 0}`;
    const kszt = `M${500 + s * 30} 470 C${500 + s * 26} 420 ${500 + s * 40} 380 ${500 + s * 84} 362 C${500 + s * 132} 346 ${500 + s * 172} 372 ${500 + s * 176} 424 C${500 + s * 178} 476 ${500 + s * 146} 520 ${500 + s * 100} 524 C${500 + s * 60} 526 ${500 + s * 34} 508 ${500 + s * 30} 470 Z`;
    if (OBR) return cz(kszt);
    // powieka: gniewny skos ku środkowi
    const zz = Math.min(1, zam); const y1 = 446 + zz * 96; const y2 = 384 + zz * 146;
    const pow = `M${500 + s * 10} 330 L${500 + s * 200} 330 L${500 + s * 200} ${y2} C${500 + s * 150} ${y2 + 14} ${500 + s * 80} ${y1 - 10} ${500 + s * 10} ${y1 + 26} Z`;
    return `<clipPath id="${id}"><path d="${kszt}"/></clipPath><path d="${kszt}" fill="${C.w}"/><g clip-path="url(#${id})"><path d="M${500 + s * 20} 540 L${500 + s * 190} 540 L${500 + s * 190} 400 C${500 + s * 176} 480 ${500 + s * 120} 506 ${500 + s * 20} 480 Z" fill="#ffc48f"/>
      <ellipse cx="${x + look - s * 4}" cy="446" rx="33" ry="45" fill="${C.k}"/><ellipse cx="${x + look - s * 4}" cy="452" rx="20" ry="30" fill="url(#gz)"/><ellipse cx="${x + look - s * 4}" cy="450" rx="8.5" ry="24" fill="${C.k}"/><circle cx="${x + look + 11 - s * 4}" cy="447" r="8.5" fill="#fff"/>
      <path d="${pow}" fill="url(#gb)"/><path d="${pow}" fill="none" stroke="${C.k}" stroke-width="15"/><path d="M${500 + s * 62} 388 C${500 + s * 92} 362 ${500 + s * 134} 362 ${500 + s * 158} 390 C${500 + s * 128} 376 ${500 + s * 94} 376 ${500 + s * 62} 388 Z" fill="${C.h}"/>${zam > .7 ? `<path d="M${500 + s * 44} 486 C${500 + s * 70} 508 ${500 + s * 124} 504 ${500 + s * 158} 462" fill="none" stroke="${C.k}" stroke-width="15" stroke-linecap="round"/>` : ''}</g><path d="${kszt}" fill="none" stroke="${C.k}" stroke-width="16" stroke-linejoin="round"/>`; };
  const cialo = cz(pancerz, {
    cien: 'M180 600 C260 640 300 700 380 730 C460 756 540 756 620 730 C700 700 740 640 820 600 L820 830 L180 830 Z M500 470 C470 520 440 540 380 548 C440 566 480 560 500 540 C520 560 560 566 620 548 C560 540 530 520 500 470 Z',
    swiatlo: 'M244 414 L304 420 C340 420 380 440 420 452 C360 474 312 520 288 596 C272 560 262 520 262 470 Z M756 414 L696 420 C660 420 620 440 580 452 C640 474 688 520 712 596 C728 560 738 520 738 470 Z',
    blik: 'M262 428 L300 434 C312 440 322 452 326 470 C306 492 294 516 286 548 C274 510 276 470 262 428 Z M738 428 L700 434 C688 440 678 452 674 470 C694 492 706 516 714 548 C726 510 724 470 738 428 Z' });
  // paszcza: groźny uśmiech z zębami
  const paszcza = `<path d="M372 622 C420 660 460 668 500 668 C540 668 580 660 628 622 C622 700 566 742 500 742 C434 742 378 700 372 622 Z" fill="${C.k}"/><path d="M398 648 L414 690 L436 664 L458 704 L480 672 L500 708 L520 672 L542 704 L564 664 L586 690 L602 648 C566 668 534 674 500 674 C466 674 434 668 398 648 Z" fill="${C.w}"/><path d="M440 730 C470 706 530 706 560 730 C540 740 520 742 500 742 C480 742 460 740 440 730 Z" fill="${C.m}"/>
    <path d="M352 612 C360 626 372 634 386 636 M648 612 C640 626 628 634 614 636" stroke="${C.k}" stroke-width="14" stroke-linecap="round" fill="none"/>`;
  const plamki = `<path d="M420 494 C400 506 386 520 376 538 M580 494 C600 506 614 520 624 538" stroke="none" fill="none"/><g fill="${C.d}"><circle cx="322" cy="600" r="11"/><circle cx="352" cy="570" r="7"/><circle cx="678" cy="600" r="11"/><circle cx="648" cy="570" r="7"/></g>`;
  if (OBR) return `<g transform="translate(0 ${bob.toFixed(2)})"><g transform="translate(1000 0) scale(-1 1)">${polowa({ snap: snapL, noga, ramie })}</g>${polowa({ snap, noga, ramie })}${cialo}${oko(-1)}${oko(1)}${OBR[0] === C.k ? [0, 1].map((i) => `<path ${i ? 'transform="translate(1000 0) scale(-1 1)"' : ''} d="M650 380 L780 390 L830 470 L830 640 L700 620 Z" fill="${C.k}"/>`).join('') : ''}</g>`;
  return `<g transform="translate(0 ${bob.toFixed(2)})">${`<g transform="translate(1000 0) scale(-1 1)">${polowa({ snap: snapL, noga, ramie })}</g>`}${polowa({ snap, noga, ramie })}${cialo}${plamki}${paszcza}${oko(-1)}${oko(1)}</g>`; }

const defs = `<linearGradient id="gb" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="960"><stop offset="0" stop-color="#ff4a35"/><stop offset=".5" stop-color="${C.m}"/><stop offset="1" stop-color="#b5121f"/></linearGradient>
 <radialGradient id="gz"><stop offset="0" stop-color="#ffd257"/><stop offset="1" stop-color="#ff7a1c"/></radialGradient>`;
// krab z obrysem: ciemny + biały (albo inny kolor) dookoła całej sylwetki
function logo(o = {}) { const { bialy = '#fff', gr = 56 } = o; const w = (kol, sz) => { OBR = [kol, sz]; const x = krab(o); OBR = null; return x; };
  return `${bialy ? w(bialy, gr) : ''}${w(C.k, 36)}${krab(o)}`; }
module.exports = { krab, logo, defs, C };
