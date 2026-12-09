'use strict'
const ByteStream = require('../ByteStream')

// Compact test helpers share the same NodeBrawl primitives as live packets.
class Reader extends ByteStream {
  int() {
    return this.readInt()
  }
  byte() {
    return this.readByte()
  }
  string() {
    return this.readString()
  }
  end() {
    if (this.offset !== this.buffer.length) throw new Error('Trailing command bytes')
  }
}
class Writer extends ByteStream {
  int(value) {
    this.writeInt(value)
    return this
  }
  byte(value) {
    this.writeByte(value)
    return this
  }
  string(value) {
    this.writeString(value)
    return this
  }
}
// Original 1.70 server's independent inbound/outbound ARC4 streams and warmup.
class RC4 {
  constructor(key = Buffer.from('fhsd6f86f67rt8fw78fw789we78r9789wer6renonce')) {
    this.s = Uint8Array.from({ length: 256 }, (_, i) => i)
    this.i = this.j = 0
    let j = 0
    for (let i = 0; i < 256; i++) {
      j = (j + this.s[i] + key[i % key.length]) & 255
      const previous = this.s[i]
      this.s[i] = this.s[j]
      this.s[j] = previous
    }
    this.apply(key)
  }
  apply(input) {
    const b = Buffer.alloc(input.length)
    for (let p = 0; p < input.length; p++) {
      this.i = (this.i + 1) & 255
      this.j = (this.j + this.s[this.i]) & 255
      const previous = this.s[this.i]
      this.s[this.i] = this.s[this.j]
      this.s[this.j] = previous
      b[p] = input[p] ^ this.s[(this.s[this.i] + this.s[this.j]) & 255]
    }
    return b
  }
}
function frame(id, version, body) {
  const h = Buffer.alloc(7)
  h.writeUInt16BE(id)
  h.writeUIntBE(body.length, 2, 3)
  h.writeUInt16BE(version, 5)
  return Buffer.concat([h, body])
}
module.exports = { Reader, Writer, RC4, frame }
