//CoC1.70 ARMv7 decode VM0x767d4; server base VM0x771d0
class LogicAllianceUnitReceivedCommand {
  static type = 5

  static decode(stream) {
    const donorName = stream.readString() //donorName
    const characterDataId = stream.readInt() //characterDataId
    const commandId = stream.readInt() //commandId
    const subTick = stream.readInt() //subTick
    return { type: 5, donorName, characterDataId, commandId, subTick }
  }

  static encode(stream, command) {
    stream.writeString(command.donorName) //donorName
    stream.writeInt(command.characterDataId) //characterDataId
    stream.writeInt(command.commandId) //commandId
    stream.writeInt(command.subTick) //subTick
  }
}

module.exports = LogicAllianceUnitReceivedCommand
