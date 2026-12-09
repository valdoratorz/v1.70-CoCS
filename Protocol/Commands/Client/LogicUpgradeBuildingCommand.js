//CoC1.70 ARMv7 native decode at VM0x763e8
class LogicUpgradeBuildingCommand {
  static type = 502

  static decode(stream) {
    const type = 502 //commandType
    const id = stream.readInt() //id
    const subTick = stream.readInt() //commandSubTick
    return { type, id, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.id) //id
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicUpgradeBuildingCommand
