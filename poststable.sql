CREATE TABLE IF NOT EXISTS `associate_db`.`posts` (
  `id` INT AUTO_INCREMENT NOT NULL,
  `title` VARCHAR(20) NULL,
  `author` VARCHAR(20) NULL,
  `content` MEDIUMTEXT NULL,
  `created_at` DATETIME NULL,
  PRIMARY KEY (`id`))
ENGINE = InnoDB;