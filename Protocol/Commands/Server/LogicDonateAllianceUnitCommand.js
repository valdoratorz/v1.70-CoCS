//CoC1.70 ARMv7 decode VM0x76d38; server base VM0x771d0
class LogicDonateAllianceUnitCommand {
  static type = 4

  static decode(stream) {
    const streamEntryId = stream.readInt() //streamEntryId
    const characterDataId = stream.readInt() //characterDataId
    const commandId = stream.readInt() //commandId
    const subTick = stream.readInt() //subTick
    return { type: 4, streamEntryId, characterDataId, commandId, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.streamEntryId) //streamEntryId
    stream.writeInt(command.characterDataId) //characterDataId
    stream.writeInt(command.commandId) //commandId
    stream.writeInt(command.subTick) //subTick
  }
}

module.exports = LogicDonateAllianceUnitCommand
