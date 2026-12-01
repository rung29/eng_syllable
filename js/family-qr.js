// 本機產生版本 6-L QR Code。邀請碼只放在 URL fragment，不會隨 HTTP 請求傳送。
window.createFamilyInviteQr = function (inviteUrl) {
  const SIZE = 41;
  const DATA_CODEWORDS = 136;
  const ECC_CODEWORDS_PER_BLOCK = 18;
  const BLOCK_DATA_CODEWORDS = 68;
  const bytes = new TextEncoder().encode(inviteUrl);
  const capacity = DATA_CODEWORDS * 8;
  if (bytes.length > 134) throw new Error('邀請網址太長，無法產生 QR Code。');

  const bits = [];
  const appendBits = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  appendBits(0b0100, 4); // Byte mode
  appendBits(bytes.length, 8);
  bytes.forEach(byte => appendBits(byte, 8));
  for (let i = 0, count = Math.min(4, capacity - bits.length); i < count; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    data.push(bits.slice(i, i + 8).reduce((value, bit) => (value << 1) | bit, 0));
  }
  for (let pad = 0; data.length < DATA_CODEWORDS; pad++) data.push(pad % 2 ? 0x11 : 0xEC);

  const multiply = (left, right) => {
    let product = 0;
    for (let i = 0; i < 8; i++) {
      if (right & 1) product ^= left;
      const high = left & 0x80;
      left = (left << 1) & 0xFF;
      if (high) left ^= 0x1D;
      right >>>= 1;
    }
    return product;
  };
  const roots = [];
  let root = 1;
  for (let i = 0; i < ECC_CODEWORDS_PER_BLOCK; i++) {
    roots.push(root);
    root = multiply(root, 2);
  }
  let generator = [1];
  roots.forEach(value => {
    const next = Array(generator.length + 1).fill(0);
    generator.forEach((coefficient, index) => {
      next[index] ^= coefficient;
      next[index + 1] ^= multiply(coefficient, value);
    });
    generator = next;
  });
  const remainder = message => {
    const work = [...message, ...Array(ECC_CODEWORDS_PER_BLOCK).fill(0)];
    for (let i = 0; i < message.length; i++) {
      const factor = work[i];
      if (factor) generator.forEach((coefficient, offset) => {
        work[i + offset] ^= multiply(coefficient, factor);
      });
    }
    return work.slice(-ECC_CODEWORDS_PER_BLOCK);
  };

  const blocks = [data.slice(0, BLOCK_DATA_CODEWORDS), data.slice(BLOCK_DATA_CODEWORDS)];
  const ecc = blocks.map(remainder);
  const codewords = [];
  for (let i = 0; i < BLOCK_DATA_CODEWORDS; i++) blocks.forEach(block => codewords.push(block[i]));
  for (let i = 0; i < ECC_CODEWORDS_PER_BLOCK; i++) ecc.forEach(block => codewords.push(block[i]));

  const blankMatrix = () => ({
    modules: Array.from({ length: SIZE }, () => Array(SIZE).fill(false)),
    functions: Array.from({ length: SIZE }, () => Array(SIZE).fill(false))
  });
  const setFunction = (matrix, row, col, dark) => {
    if (row >= 0 && row < SIZE && col >= 0 && col < SIZE) {
      matrix.modules[row][col] = dark;
      matrix.functions[row][col] = true;
    }
  };
  const drawFinder = (matrix, top, left) => {
    for (let row = -1; row <= 7; row++) for (let col = -1; col <= 7; col++) {
      const distance = Math.max(Math.abs(row - 3), Math.abs(col - 3));
      setFunction(matrix, top + row, left + col, distance !== 2 && distance <= 3);
    }
  };
  const baseMatrix = () => {
    const matrix = blankMatrix();
    drawFinder(matrix, 0, 0);
    drawFinder(matrix, 0, SIZE - 7);
    drawFinder(matrix, SIZE - 7, 0);
    for (let row = -2; row <= 2; row++) for (let col = -2; col <= 2; col++) {
      setFunction(matrix, 34 + row, 34 + col, Math.max(Math.abs(row), Math.abs(col)) !== 1);
    }
    for (let i = 8; i < SIZE - 8; i++) {
      if (!matrix.functions[6][i]) setFunction(matrix, 6, i, i % 2 === 0);
      if (!matrix.functions[i][6]) setFunction(matrix, i, 6, i % 2 === 0);
    }
    return matrix;
  };
  const drawFormat = (matrix, mask) => {
    const formatData = (0b01 << 3) | mask; // Error correction level L
    let remainderBits = formatData << 10;
    for (let i = 14; i >= 10; i--) {
      if ((remainderBits >>> i) & 1) remainderBits ^= 0x537 << (i - 10);
    }
    const format = ((formatData << 10) | remainderBits) ^ 0x5412;
    const bit = index => ((format >>> index) & 1) !== 0;
    for (let i = 0; i <= 5; i++) setFunction(matrix, i, 8, bit(i));
    setFunction(matrix, 7, 8, bit(6));
    setFunction(matrix, 8, 8, bit(7));
    setFunction(matrix, 8, 7, bit(8));
    for (let i = 9; i < 15; i++) setFunction(matrix, 8, 14 - i, bit(i));
    for (let i = 0; i < 8; i++) setFunction(matrix, 8, SIZE - 1 - i, bit(i));
    for (let i = 8; i < 15; i++) setFunction(matrix, SIZE - 15 + i, 8, bit(i));
    setFunction(matrix, SIZE - 8, 8, true);
  };
  const maskAt = (mask, row, col) => {
    switch (mask) {
      case 0: return (row + col) % 2 === 0;
      case 1: return row % 2 === 0;
      case 2: return col % 3 === 0;
      case 3: return (row + col) % 3 === 0;
      case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
      case 5: return (row * col) % 2 + (row * col) % 3 === 0;
      case 6: return ((row * col) % 2 + (row * col) % 3) % 2 === 0;
      default: return ((row + col) % 2 + (row * col) % 3) % 2 === 0;
    }
  };
  const drawData = (matrix, mask) => {
    let bitIndex = 0;
    let upward = true;
    for (let right = SIZE - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < SIZE; step++) {
        const row = upward ? SIZE - 1 - step : step;
        for (let offset = 0; offset < 2; offset++) {
          const col = right - offset;
          if (matrix.functions[row][col]) continue;
          const value = bitIndex < codewords.length * 8
            ? (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1
            : 0;
          matrix.modules[row][col] = Boolean(value) !== maskAt(mask, row, col);
          bitIndex++;
        }
      }
      upward = !upward;
    }
  };
  const penalty = matrix => {
    let score = 0;
    const lines = [...matrix.modules, ...Array.from({ length: SIZE }, (_, col) => matrix.modules.map(row => row[col]))];
    lines.forEach(line => {
      let run = 1;
      for (let i = 1; i <= SIZE; i++) {
        if (i < SIZE && line[i] === line[i - 1]) run++;
        else {
          if (run >= 5) score += 3 + run - 5;
          run = 1;
        }
      }
      const padded = [false, false, false, false, ...line, false, false, false, false];
      for (let i = 0; i <= padded.length - 11; i++) {
        if (padded[i] && !padded[i + 1] && padded[i + 2] && padded[i + 3] && padded[i + 4] && !padded[i + 5] && padded[i + 6]) {
          const leftClear = i >= 4 && padded.slice(i - 4, i).every(value => !value);
          const rightClear = padded.slice(i + 7, i + 11).every(value => !value);
          if (leftClear || rightClear) score += 40;
        }
      }
    });
    for (let row = 0; row < SIZE - 1; row++) for (let col = 0; col < SIZE - 1; col++) {
      const value = matrix.modules[row][col];
      if (matrix.modules[row][col + 1] === value && matrix.modules[row + 1][col] === value && matrix.modules[row + 1][col + 1] === value) score += 3;
    }
    const dark = matrix.modules.reduce((sum, row) => sum + row.filter(Boolean).length, 0);
    score += Math.floor(Math.abs(dark * 20 - SIZE * SIZE * 10) / (SIZE * SIZE)) * 10;
    return score;
  };

  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const matrix = baseMatrix();
    drawFormat(matrix, mask);
    drawData(matrix, mask);
    const score = penalty(matrix);
    if (!best || score < best.score) best = { matrix, score };
  }

  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('viewBox', '0 0 49 49');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '家庭同步加入 QR Code');
  svg.setAttribute('shape-rendering', 'crispEdges');
  const background = document.createElementNS(namespace, 'path');
  background.setAttribute('d', 'M0 0h49v49H0z');
  background.setAttribute('fill', '#fff');
  svg.append(background);
  let path = '';
  best.matrix.modules.forEach((row, rowIndex) => row.forEach((dark, colIndex) => {
    if (dark) path += `M${colIndex + 4} ${rowIndex + 4}h1v1h-1z`;
  }));
  const squares = document.createElementNS(namespace, 'path');
  squares.setAttribute('d', path);
  squares.setAttribute('fill', '#193b35');
  svg.append(squares);
  return svg;
};
