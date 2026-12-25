const UserPlaylist = require("../Models/UserPlaylist");

const filterFor = userId => ({ userId, guildId: null, name: "Favoritas" });

async function save(userId, song) {
  const filter = filterFor(userId);
  const list = await UserPlaylist.findOneAndUpdate(filter, { $setOnInsert: filter }, { upsert: true, returnDocument: "after" });
  const result = await UserPlaylist.updateOne({ _id: list.id, "songs.url": { $ne: song.url } }, {
    $push: { songs: {
      songId: song.id || song.url, title: song.name, url: song.url,
      artist: song.artist || song.uploader?.name || "Desconocido",
      duration: song.formattedDuration, thumbnail: song.thumbnail,
    } },
  });
  return !!result.modifiedCount;
}

module.exports = { filterFor, save };
