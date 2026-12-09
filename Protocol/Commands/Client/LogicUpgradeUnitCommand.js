//CoC1.70 ARMv7 native decode at VM0x7654c
class LogicUpgradeUnitCommand {
  static type = 516

  static decode(stream) {
    const type = 516 //commandType
    const id = stream.readInt() //id
    const dataId = stream.readInt() //dataId
    const subTick = stream.readInt() //commandSubTick
    return { type, id, dataId, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.id) //id
    stream.writeInt(command.dataId) //dataId
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicUpgradeUnitCommand
