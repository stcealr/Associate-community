CREATE TABLE IF NOT EXISTS `associate_db`.`user` (
  `datetime` DATE NULL,
  `username` VARCHAR(20) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password` MEDIUMTEXT NULL,
  PRIMARY KEY (`username`, `email`))
ENGINE = InnoDB;