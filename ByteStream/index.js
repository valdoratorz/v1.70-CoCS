const ByteArray = require('./ByteArray')

/**
 * ByteStream
 *
 * For clear communication between client and server.
 *
 */
class ByteStream {
  constructor(data) {
    // eslint-disable-next-line new-cap
    this.buffer = data != null ? data : Buffer.alloc(0)
    this.length = 0
    this.offset = 0
    this.bitOffset = 0
  }

  /**
   *  Reading Int from Bytes
   * @returns { Number } Int
   */
  requireBytes(length) {
    if (!Number.isInteger(length) || length < 0 || this.offset + length > this.buffer.length) {
      throw new Error('Truncated ByteStream')
    }
  }

  readInt() {
    this.bitOffset = 0
    this.requireBytes(4)
    const value = this.buffer.readInt32BE(this.offset)
    this.offset += 4
    return value
  }

  readByte() {
    this.requireBytes(1)
    return this.buffer[this.offset++]
  }

  skip(len) {
    this.bitOffset += len
  }

  /**
   *  Reading Short from Bytes (`commonly isn't used.`)
   * @returns { Number } Short
   */
  readShort() {
    this.bitOffset = 0
    return (this.buffer[this.offset++] << 8) | this.buffer[this.offset++]
  }

  /**
   * Writing value to Bytes as Short (c`ommonly isn't used`)
   * @param {Number} value Your value to write.
   */
  writeShort(value) {
    this.bitOffset = 0
    this.ensureCapacity(2)
    this.buffer[this.offset++] = value >> 8
    this.buffer[this.offset++] = value
  }

  /**
   * Writing value to Bytes as Int
   * @param {Number} value Your value to write.
   */
  writeInt(value) {
    this.bitOffset = 0
    this.ensureCapacity(4)
    this.buffer[this.offset++] = value >> 24
    this.buffer[this.offset++] = value >> 16
    this.buffer[this.offset++] = value >> 8
    this.buffer[this.offset++] = value
  }

  /**
   * Get Bytes in String
   * @returns { String } Bytes in String form (`AA-BB-CC`)
   */
  getHex() {
    return ByteArray.bytesToHex(this.buffer)
  }

  /**
   *  Reading String from Bytes
   * @returns { String } String
   */
  readString() {
    const length = this.readInt()
    if (length === -1) return null
    if (length > 1024 * 1024) throw new Error('String too long')
    this.requireBytes(length)
    const value = this.buffer.toString('utf8', this.offset, this.offset + length)
    this.offset += length
    return value
  }

  /**
   * Reading VarInt from Bytes
   * @returns { Number } VarInt
   */
  readVInt() {
    let result = 0,
      shift = 0,
      s = 0,
      a1 = 0,
      a2 = 0
    do {
      let byte = this.buffer[this.offset++]
      if (shift === 0) {
        a1 = (byte & 0x40) >> 6
        a2 = (byte & 0x80) >> 7
        s = (byte << 1) & ~0x181
        byte = s | (a2 << 7) | a1
      }
      result |= (byte & 0x7f) << shift
      shift += 7
      if (!(byte & 0x80)) {
        break
      }
    } while (true)

    return (result >> 1) ^ -(result & 1)
  }

  /**
   * Reading 2 VarInts from Bytes
   * @returns { Array<Number> } Commonly CSVID and ReferenceID
   */
  readDataReference() {
    const a1 = this.readVInt()
    return [a1, a1 == 0 ? 0 : this.readVInt()]
  }

  /**
   * Writing values to Bytes as VarInts
   * If value1 is 0, then 2nd value doesn't used
   *
   * @param {Number} value1 Your value to write. Commonly it's a CSVID
   * @param {Number} value2 Your value to write. Commonly it's a ReferenceID
   */
  writeDataReference(value1, value2) {
    if (value1 < 1) {
      this.writeVInt(0)
    } else {
      this.writeVInt(value1)
      this.writeVInt(value2)
    }
  }

  /**
   * Writing value to Bytes as VarInt
   * @param {Number} value Your value to write.
   */
  writeVInt(value) {
    this.bitOffset = 0
    let temp = (value >> 25) & 0x40

    let flipped = value ^ (value >> 31)

    temp |= value & 0x3f

    value >>= 6
    flipped >>= 6

    if (flipped === 0) {
      this.writeByte(temp)
      return 0
    }

    this.writeByte(temp | 0x80)

    flipped >>= 7
    let r = 0

    if (flipped) {
      r = 0x80
    }

    this.writeByte((value & 0x7f) | r)

    value >>= 7

    while (flipped !== 0) {
      flipped >>= 7
      r = 0
      if (flipped) {
        r = 0x80
      }
      this.writeByte((value & 0x7f) | r)
      value >>= 7
    }
  }

  /**
   * Writing value to Bytes as Boolean
   * @param {Boolean} value Your value to write.
   */
  writeBoolean(value) {
    if (this.bitOffset === 0) {
      this.ensureCapacity(1)
      this.buffer[this.offset++] = 0
    }

    if (value) {
      this.buffer[this.offset - 1] |= 1 << this.bitOffset
    }

    this.bitOffset = (this.bitOffset + 1) & 7
  }

  /**
   * Reading Boolean from Bytes
   * @returns { Boolean } Boolean (`true|false`)
   */
  readBoolean() {
    return this.readVInt() >= 1
  }

  /**
   * Writing value to Bytes as String
   * @param {String} value Your value to write.
   */
  writeString(value) {
    if (value == null) {
      this.writeInt(-1)
      return
    }
    const bytes = Buffer.from(value, 'utf8')
    if (bytes.length > 1024 * 1024) throw new Error('String too long')
    this.writeInt(bytes.length)
    this.ensureCapacity(bytes.length)
    bytes.copy(this.buffer, this.offset)
    this.offset += bytes.length
  }

  /**
   * Writing value to Bytes as String (`You can just use writeString()`)
   * @param {String} value Your value to write.
   */
  writeStringReference = this.writeString

  /**
   * Writing value to Bytes as LongLong (`commonly isn't used`)
   * @param {Number} value Your value to write.
   */
  writeLongLong(value) {
    this.writeInt(value >> 32)
    this.writeInt(value)
  }

  /**
   * Writing values to Bytes as VarInts
   *
   * @param {Number} value1 Your value to write.
   * @param {Number} value2 Your value to write.
   */
  writeLogicLong(value1, value2) {
    this.writeVInt(value1)
    this.writeVInt(value2)
  }

  /**
   * Reading 2 VarInts from Bytes
   * @returns { Array<Number> } LogicLong VarInts
   */
  readLogicLong() {
    return [this.readVInt(), this.readVInt()]
  }

  /**
   * Writing values to Bytes as Ints
   *
   * @param {Number} value1 Your value to write.
   * @param {Number} value2 Your value to write.
   */
  writeLong(value1, value2) {
    this.writeInt(value1)
    this.writeInt(value2)
  }

  /**
   * Reading 2 Ints from Bytes
   * @returns { Array<Number> } Long Ints
   */
  readLong() {
    return [this.readInt(), this.readInt()]
  }

  /**
   * Writing value to Bytes as Byte
   * @param {Number} value Your value to write.
   */
  writeByte(value) {
    this.bitOffset = 0
    this.ensureCapacity(1)
    this.buffer[this.offset++] = value
  }

  /**
   * Writing value to Bytes as ByteArray
   * @param {Buffer} buffer Your buffer to write.
   */
  writeBytes(buffer) {
    if (buffer == null) {
      this.writeInt(-1) //byteCount
      return
    }
    if (!Buffer.isBuffer(buffer)) throw new Error('Expected byte buffer')
    this.writeInt(buffer.length) //byteCount
    this.ensureCapacity(buffer.length)
    buffer.copy(this.buffer, this.offset)
    this.offset += buffer.length
  }

  readBytes(maximum = 1048576) {
    const length = this.readInt() //byteCount
    if (length === -1) return null
    if (length < 0 || length > maximum) throw new Error('Invalid byte array length')
    this.requireBytes(length)
    const bytes = Buffer.from(this.buffer.subarray(this.offset, this.offset + length))
    this.offset += length
    return bytes
  }

  /**
   * Adding more space to Buffer
   * @param {Number} capacity Amount of new space
   */
  ensureCapacity(capacity) {
    const requiredLength = this.offset + capacity
    if (requiredLength <= this.buffer.length) return

    const expanded = Buffer.alloc(requiredLength)
    this.buffer.copy(expanded)
    this.buffer = expanded
  }

  /**
   * Send a packet to the server.
   */
  send() {
    throw new Error('Use PiranhaMessage.send with the CoC encrypted transport')
  }
}

module.exports = ByteStream
