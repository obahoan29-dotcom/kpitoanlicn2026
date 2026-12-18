function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var rootName = "KPI_MINH_CHUNG_YKB";
    var rootFolder = getOrCreateFolder(DriveApp.getRootFolder(), rootName);

    // Tự động tạo cây thư mục: Năm học / Tổ / Giáo viên / Kỳ
    var currentFolder = rootFolder;
    var parts = (data.folderPath || "Chung").split("/");
    for (var i = 0; i < parts.length; i++) {
      if (parts[i]) currentFolder = getOrCreateFolder(currentFolder, parts[i]);
    }

    var decoded = Utilities.base64Decode(data.base64);
    var blob = Utilities.newBlob(decoded, data.mimeType, data.fileName);
    var file = currentFolder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      fileId: file.getId(),
      fileUrl: file.getUrl()
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function getOrCreateFolder(parent, name) {
  var folders = parent.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : parent.createFolder(name);
}