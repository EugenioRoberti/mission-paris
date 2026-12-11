"use strict";

/*
 * Generatore QR minimale e autonomo per Mission Paris.
 * Usa un QR versione 8, livello di correzione L e codifica byte UTF-8.
 */
(function exposeMissionQr() {
  const VERSION = 8;
  const SIZE = VERSION * 4 + 17;
  const DATA_CODEWORDS = 194;
  const BLOCK_COUNT = 2;
  const DATA_PER_BLOCK = 97;
  const ECC_PER_BLOCK = 24;

  function appendBits(bits, value, length) {
    for (let index = length - 1; index >= 0; index -= 1) {
      bits.push((value >>> index) & 1);
    }
  }

  function multiply(a, b) {
    let result = 0;
    let x = a;
    let y = b;
    while (y !== 0) {
      if (y & 1) result ^= x;
      y >>>= 1;
      x = (x << 1) ^ ((x >>> 7) * 0x11d);
    }
    return result;
  }

  function reedSolomonDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let root = 1;
    for (let index = 0; index < degree; index += 1) {
      for (let position = 0; position < result.length; position += 1) {
        result[position] = multiply(result[position], root);
        if (position + 1 < result.length) result[position] ^= result[position + 1];
      }
      root = multiply(root, 2);
    }
    return result;
  }

  function reedSolomonRemainder(data, divisor) {
    const result = new Uint8Array(divisor.length);
    data.forEach(value => {
      const factor = value ^ result[0];
      result.copyWithin(0, 1);
      result[result.length - 1] = 0;
      divisor.forEach((coefficient, index) => {
        result[index] ^= multiply(coefficient, factor);
      });
    });
    return result;
  }

  function makeCodewords(text) {
    const bytes = [...new TextEncoder().encode(text)];
    if (bytes.length > 192) throw new RangeError("Il collegamento è troppo lungo per il QR code.");

    const bits = [];
    appendBits(bits, 0b0100, 4);
    appendBits(bits, bytes.length, 8);
    bytes.forEach(byte => appendBits(bits, byte, 8));

    const capacity = DATA_CODEWORDS * 8;
    appendBits(bits, 0, Math.min(4, capacity - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const data = [];
    for (let index = 0; index < bits.length; index += 8) {
      data.push(bits.slice(index, index + 8).reduce((value, bit) => (value << 1) | bit, 0));
    }
    for (let pad = 0; data.length < DATA_CODEWORDS; pad += 1) {
      data.push(pad % 2 === 0 ? 0xec : 0x11);
    }

    const divisor = reedSolomonDivisor(ECC_PER_BLOCK);
    const blocks = Array.from({ length: BLOCK_COUNT }, (_, index) => {
      const block = data.slice(index * DATA_PER_BLOCK, (index + 1) * DATA_PER_BLOCK);
      return { data: block, ecc: [...reedSolomonRemainder(block, divisor)] };
    });

    const result = [];
    for (let index = 0; index < DATA_PER_BLOCK; index += 1) {
      blocks.forEach(block => result.push(block.data[index]));
    }
    for (let index = 0; index < ECC_PER_BLOCK; index += 1) {
      blocks.forEach(block => result.push(block.ecc[index]));
    }
    return result;
  }

  function makeMatrix(text) {
    const modules = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
    const functions = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));

    function setFunction(x, y, dark) {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
      modules[y][x] = dark;
      functions[y][x] = true;
    }

    function drawFinder(centerX, centerY) {
      for (let dy = -4; dy <= 4; dy += 1) {
        for (let dx = -4; dx <= 4; dx += 1) {
          const distance = Math.max(Math.abs(dx), Math.abs(dy));
          setFunction(centerX + dx, centerY + dy, distance !== 2 && distance !== 4);
        }
      }
    }

    function drawAlignment(centerX, centerY) {
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          setFunction(centerX + dx, centerY + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }

    drawFinder(3, 3);
    drawFinder(SIZE - 4, 3);
    drawFinder(3, SIZE - 4);

    const alignment = [6, 24, 42];
    alignment.forEach((x, column) => {
      alignment.forEach((y, row) => {
        const overlapsFinder = (column === 0 && row === 0)
          || (column === 0 && row === alignment.length - 1)
          || (column === alignment.length - 1 && row === 0);
        if (!overlapsFinder) drawAlignment(x, y);
      });
    });

    for (let index = 0; index < SIZE; index += 1) {
      if (!functions[6][index]) setFunction(index, 6, index % 2 === 0);
      if (!functions[index][6]) setFunction(6, index, index % 2 === 0);
    }

    const formatLocations = [];
    for (let index = 0; index <= 5; index += 1) formatLocations.push([8, index]);
    formatLocations.push([8, 7], [8, 8], [7, 8]);
    for (let index = 9; index < 15; index += 1) formatLocations.push([14 - index, 8]);
    for (let index = 0; index < 8; index += 1) formatLocations.push([SIZE - 1 - index, 8]);
    for (let index = 8; index < 15; index += 1) formatLocations.push([8, SIZE - 15 + index]);
    formatLocations.forEach(([x, y]) => setFunction(x, y, false));
    setFunction(8, SIZE - 8, true);

    let versionRemainder = VERSION << 12;
    for (let bit = 17; bit >= 12; bit -= 1) {
      if (((versionRemainder >>> bit) & 1) !== 0) versionRemainder ^= 0x1f25 << (bit - 12);
    }
    const versionBits = (VERSION << 12) | versionRemainder;
    for (let index = 0; index < 18; index += 1) {
      const dark = ((versionBits >>> index) & 1) !== 0;
      const first = SIZE - 11 + (index % 3);
      const second = Math.floor(index / 3);
      setFunction(first, second, dark);
      setFunction(second, first, dark);
    }

    const codewords = makeCodewords(text);
    const dataBits = [];
    codewords.forEach(codeword => appendBits(dataBits, codeword, 8));
    let bitIndex = 0;
    let upward = true;

    for (let right = SIZE - 1; right >= 1; right -= 2) {
      if (right === 6) right -= 1;
      for (let vertical = 0; vertical < SIZE; vertical += 1) {
        const y = upward ? SIZE - 1 - vertical : vertical;
        for (let offset = 0; offset < 2; offset += 1) {
          const x = right - offset;
          if (functions[y][x]) continue;
          const bit = bitIndex < dataBits.length ? dataBits[bitIndex] === 1 : false;
          modules[y][x] = bit !== ((x + y) % 2 === 0);
          bitIndex += 1;
        }
      }
      upward = !upward;
    }

    const formatData = 0b01 << 3;
    let formatRemainder = formatData << 10;
    for (let bit = 14; bit >= 10; bit -= 1) {
      if (((formatRemainder >>> bit) & 1) !== 0) formatRemainder ^= 0x537 << (bit - 10);
    }
    const formatBits = ((formatData << 10) | formatRemainder) ^ 0x5412;
    const formatBit = index => ((formatBits >>> index) & 1) !== 0;

    for (let index = 0; index <= 5; index += 1) setFunction(8, index, formatBit(index));
    setFunction(8, 7, formatBit(6));
    setFunction(8, 8, formatBit(7));
    setFunction(7, 8, formatBit(8));
    for (let index = 9; index < 15; index += 1) setFunction(14 - index, 8, formatBit(index));
    for (let index = 0; index < 8; index += 1) setFunction(SIZE - 1 - index, 8, formatBit(index));
    for (let index = 8; index < 15; index += 1) setFunction(8, SIZE - 15 + index, formatBit(index));
    setFunction(8, SIZE - 8, true);

    return modules;
  }

  function render(canvas, text, options = {}) {
    const matrix = makeMatrix(text);
    const border = options.border ?? 4;
    const scale = options.scale ?? 6;
    const moduleCount = SIZE + border * 2;
    const context = canvas.getContext("2d");
    canvas.width = moduleCount * scale;
    canvas.height = moduleCount * scale;
    context.imageSmoothingEnabled = false;
    context.fillStyle = options.background ?? "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = options.foreground ?? "#071326";
    matrix.forEach((row, y) => {
      row.forEach((dark, x) => {
        if (dark) context.fillRect((x + border) * scale, (y + border) * scale, scale, scale);
      });
    });
    canvas.dataset.value = text;
    return text;
  }

  window.MissionQr = { render, makeMatrix };
}());
