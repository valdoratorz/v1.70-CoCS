//CoC1.70 ARMv7 native decode at VM0x7628c
class LogicUnlockBuildingCommand {
  static type = 520

  static decode(stream) {
    const type = 520 //commandType
    const id = stream.readInt() //id
    const subTick = stream.readInt() //commandSubTick
    return { type, id, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.id) //id
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicUnlockBuildingCommand
