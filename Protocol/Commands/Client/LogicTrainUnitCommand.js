//CoC1.70 ARMv7 native decode at VM0x76130
class LogicTrainUnitCommand {
  static type = 508

  static decode(stream) {
    const type = 508 //commandType
    const id = stream.readInt() //id
    const dataId = stream.readInt() //dataId
    const count = stream.readInt() //count
    const subTick = stream.readInt() //commandSubTick
    return { type, id, dataId, count, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.id) //id
    stream.writeInt(command.dataId) //dataId
    stream.writeInt(command.count) //count
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicTrainUnitCommand
