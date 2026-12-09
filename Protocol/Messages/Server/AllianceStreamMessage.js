const PiranhaMessage = require('../../PiranhaMessage')


//CoC1.70 ARMv7 StreamEntry decode VM0xa0138, ChatStreamEntry VM0x9efb0
class ChatStreamEntry {
  static encode(stream, entry) {
    stream.writeInt(entry.id) //streamEntryId
    stream.writeInt(entry.accountHighId ?? 0) //senderAccountHighId
    stream.writeInt(entry.accountLowId) //senderAccountLowId
    stream.writeString(entry.name) //senderName
    stream.writeInt(entry.level) //senderLevel
    stream.writeInt(entry.role) //senderRole
    stream.writeInt(entry.ageSeconds ?? 0) //ageSeconds
    stream.writeByte(entry.removed ? 1 : 0) //removed
    stream.writeString(entry.message) //message
  }

  static decode(stream) {
    const id = stream.readInt() //streamEntryId
    const accountHighId = stream.readInt() //senderAccountHighId
    const accountLowId = stream.readInt() //senderAccountLowId
    const name = stream.readString() //senderName
    const level = stream.readInt() //senderLevel
    const role = stream.readInt() //senderRole
    const ageSeconds = stream.readInt() //ageSeconds
    const removed = stream.readByte() === 1 //removed
    const message = stream.readString() //message
    return { id, accountHighId, accountLowId, name, level, role, ageSeconds, removed, message }
  }
}
const Chat = ChatStreamEntry

//CoC1.70 ARMv7 StreamEntry decode VM0xa0138, StreamEntry VM0x9efb0
class StreamEntry {
  static encode(stream, entry) {
    stream.writeInt(entry.id) //streamEntryId
    stream.writeInt(entry.accountHighId ?? 0) //senderAccountHighId
    stream.writeInt(entry.accountLowId) //senderAccountLowId
    stream.writeString(entry.name) //senderName
    stream.writeInt(entry.level) //senderLevel
    stream.writeInt(entry.role) //senderRole
    stream.writeInt(entry.ageSeconds ?? 0) //ageSeconds
    stream.writeByte(entry.removed ? 1 : 0) //removed
  }

  static decode(stream) {
    const id = stream.readInt() //streamEntryId
    const accountHighId = stream.readInt() //senderAccountHighId
    const accountLowId = stream.readInt() //senderAccountLowId
    const name = stream.readString() //senderName
    const level = stream.readInt() //senderLevel
    const role = stream.readInt() //senderRole
    const ageSeconds = stream.readInt() //ageSeconds
    const removed = stream.readByte() === 1 //removed
    return { id, accountHighId, accountLowId, name, level, role, ageSeconds, removed }
  }
}
const Base = StreamEntry

//CoC1.70 ARMv7 native decode VM0x9fa3c; one character DataRef per donated unit
class DonationContainer {
  static encode(stream, donor) {
    stream.writeInt(donor.highId) //donorAccountHighId
    stream.writeInt(donor.lowId) //donorAccountLowId
    stream.writeInt(donor.units.length) //donatedUnitCount
    for (const dataId of donor.units) stream.writeInt(dataId) //characterDataId
  }

  static decode(stream) {
    const highId = stream.readInt() //donorAccountHighId
    const lowId = stream.readInt() //donorAccountLowId
    const count = stream.readInt() //donatedUnitCount
    if (count < 0 || count > 1000) throw new Error('Invalid donated unit count')
    const units = []
    for (let i = 0; i < count; i++) units.push(stream.readInt()) //characterDataId
    return { highId, lowId, units }
  }
}

//CoC1.70 ARMv7 native decode VM0x9f254; wire castleLevel,totalCapacity,usedCapacity
class DonateStreamEntry {
  static encode(stream, entry) {
    Base.encode(stream, entry)
    stream.writeInt(entry.castleLevel) //castleLevel
    stream.writeInt(entry.totalCapacity) //totalCapacity
    stream.writeInt(entry.usedCapacity) //usedCapacity
    stream.writeInt(entry.donors.length) //donorCount
    for (const donor of entry.donors) DonationContainer.encode(stream, donor)
  }

  static decode(stream) {
    const entry = Base.decode(stream)
    entry.castleLevel = stream.readInt() //castleLevel
    entry.totalCapacity = stream.readInt() //totalCapacity
    entry.usedCapacity = stream.readInt() //usedCapacity
    const count = stream.readInt() //donorCount
    if (count < 0 || count > 1000) throw new Error('Invalid donor count')
    entry.donors = []
    for (let i = 0; i < count; i++) entry.donors.push(DonationContainer.decode(stream))
    return { type: 1, ...entry }
  }
}
const Donate = DonateStreamEntry

//CoC1.70 ARMv7 decode VM0x9fecc; constructor initializes state1
class JoinRequestAllianceStreamEntry {
  static encode(stream, entry) {
    Base.encode(stream, entry)
    stream.writeInt(entry.home.highId) //homeHighId
    stream.writeInt(entry.home.lowId) //homeLowId
    stream.writeString(entry.message) //message
    stream.writeString(entry.responderName) //responderName
    stream.writeInt(entry.state) //requestState
  }

  static decode(stream) {
    const entry = Base.decode(stream)
    const highId = stream.readInt() //homeHighId
    const lowId = stream.readInt() //homeLowId
    entry.home = { highId, lowId }
    entry.message = stream.readString() //message
    entry.responderName = stream.readString() //responderName
    entry.state = stream.readInt() //requestState
    return { type: 3, ...entry }
  }
}
const JoinRequest = JoinRequestAllianceStreamEntry

const entries = new Map([
  [1, Donate],
  [2, Chat],
  [3, JoinRequest]
])

class AllianceStreamEntryFactory {
  static encode(stream, entry) {
    const type = entry.type ?? 2
    const Entry = entries.get(type)
    if (!Entry) throw new Error(`Unsupported alliance stream entry ${type}`)
    stream.writeInt(type) //streamEntryType
    Entry.encode(stream, entry)
  }

  static decode(stream) {
    const type = stream.readInt() //streamEntryType
    const Entry = entries.get(type)
    if (!Entry) throw new Error(`Unsupported alliance stream entry ${type}`)
    return Entry.decode(stream)
  }
}
const Factory = AllianceStreamEntryFactory

//CoC1.70 ARMv7 native decode VM0x9ecd0
class AllianceStreamMessage extends PiranhaMessage {
  constructor(client, entries = []) {
    super()
    this.id = 24311
    this.client = client
    this.entries = entries
  }

  encode() {
    this.writeInt(this.entries == null ? -1 : this.entries.length) //streamEntryCount
    for (const entry of this.entries || []) {
      Factory.encode(this, entry)
    }
  }

  decode() {
    const count = this.readInt() //streamEntryCount
    if (count < -1 || count > 1000) throw new Error('Invalid alliance stream length')
    this.entries = count === -1 ? null : []
    for (let i = 0; i < count; i++) {
      this.entries.push(Factory.decode(this))
    }
  }
}

module.exports = AllianceStreamMessage
