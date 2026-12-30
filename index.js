'use strict';
var through = require('through2');
module.exports = function(opt) {
  var width_design=640,
      valid_num=4,
      pieces=10,
      ignore_px=[],
      ignore_selector=[];
	if (opt) {
    width_design=opt.width_design||width_design,
    valid_num=opt.valid_num||valid_num,
    pieces=opt.pieces||pieces,
    ignore_px=opt.ignore_px||ignore_px,
    ignore_selector=opt.ignore_selector||ignore_selector;
	}
  function px2rem(file, encoding, callback) {
    if (file.isNull())  return callback(null, file);
    if (file.isStream()) return callback(createError(file, 'Streaming not supported'));

    var s_file=file.contents.toString();
    //匹配样式，名称+属性为一项
    var reg=/([^\{]*)\{([^\}]*)\}/g;
    var array_style=s_file.match(reg);
    var new_array=[];
// 源css文件内容为空时，直接返回
    if(!array_style) return callback(null,file);
    var px_reg=/\s+[0]\s+|((\s*)(-?)(\d+)(px+))/g;
    var convert=function(text){
      return text.replace(px_reg,function(word){

          var px_num = parseFloat(word);
          ignore_px.push(0);
          if(ignore_px.indexOf(px_num)>-1) return word;

          var rem_num=px_num/width_design*pieces;

          return ' ' + new Number(rem_num).toFixed(valid_num) + 'rem';
        });
    };
    //保留每个规则块以外的内容（如嵌套规则或 @media 的闭合大括号、注释）
    var last_index=0;
    var match;
    while((match=reg.exec(s_file))){
      new_array.push(s_file.slice(last_index, match.index));
      last_index=match.index+match[0].length;
      var value=match[0];
      var brace=value.indexOf('{');
      var selector=value.slice(0, brace);
      var body=value.slice(brace);
      if(ignore_selector.indexOf(selector.replace(/(^\s*)|(\s*$)/g,'')) > -1) {
        new_array.push(value);
        continue;
      }
      //选择器部分不转换，@media 条件中的 px 保持不变
      new_array.push(selector+convert(body));
    }
    new_array.push(s_file.slice(last_index));

    file.contents=new Buffer(new_array.join(''));
    this.push(file);
    callback(null, file);
  }
    return through.obj(px2rem);
};
