public with sharing class RetailTrendTasks {
    private static final String PREFIX = '[RT-UAT] ';
    private static final Set<String> STORES = new Set<String>{'梅田','三宮','堺'};
    private static final Set<String> PRODUCTS = new Set<String>{
        'アイスコーヒー','ほうじ茶','ホットコーヒー','鮭おにぎり','唐揚げ弁当','海鮮丼',
        'ヨーグルト','バニラアイス','りんご','みかん','カットすいか','鍋つゆ'
    };
    public class ReviewException extends Exception {}
    private static void check(Boolean ok) {
        if(ok!=true) throw new ReviewException('対象データ、権限、または処理状態をご確認ください。');
    }
    private static void guard() {
        Organization org=[SELECT IsSandbox,OrganizationType FROM Organization LIMIT 1];
        check((org.IsSandbox||org.OrganizationType=='Developer Edition')&&UserInfo.getUserType()=='Standard');
    }
    private static String title(String shop,String product) {
        check(STORES.contains(shop)&&PRODUCTS.contains(product));
        return PREFIX+'2026-12 / '+shop+' / '+product+' / 在庫確認';
    }
    private static String summary(Task row) {
        return JSON.serialize(new Map<String,Object>{
            'status'=>row.Status,'done'=>row.IsClosed,'note'=>row.Description,'due'=>row.ActivityDate
        });
    }
    @RemoteAction
    public static String review(String shop,String product,String actionName,String reason,
                                Integer predicted,Integer stock,Integer incoming,Integer suggested) {
        guard();
        String subject=title(shop,product);
        Id uid=UserInfo.getUserId();
        List<Task> existing=[SELECT Id,Status,IsClosed,Description,ActivityDate FROM Task
            WHERE Subject=:subject AND OwnerId=:uid AND CreatedById=:uid
            WITH USER_MODE LIMIT 2 FOR UPDATE];
        check(existing.size()<2);
        if(actionName=='read')return existing.isEmpty()?'null':summary(existing[0]);
        Id saved;
        if(actionName=='create'){
            if(!existing.isEmpty())return summary(existing[0]);
            check(new Set<String>{'納品前不足','滞留候補','要補充'}.contains(reason));
            for(Integer n:new List<Integer>{predicted,stock,incoming,suggested})
                check(n!=null&&n>=0&&n<=9999999);
            check(predicted>0 && (reason=='滞留候補'?suggested==0:suggested>0));
            Task entry=new Task(Subject=subject,OwnerId=uid,ActivityDate=Date.today().addDays(1),
                Status='Not Started',Priority=reason=='納品前不足'?'High':'Normal',
                Description='【模擬データ】'+reason+' / 翌月予測 '+predicted+' 点 / 手持ち '+stock+
                ' 点 / 入荷 '+incoming+' 点 / 推奨発注 '+suggested+' 点。実発注は行いません。');
            insert as user entry;
            saved=entry.Id;
        }else{
            check(actionName=='complete'&&!existing.isEmpty()&&!existing[0].IsClosed);
            check(new Set<String>{'補充案を確認','売場変更を検討','追加発注を見送り'}.contains(reason));
            Task old=existing[0];
            check(old.Description!=null&&old.Description.startsWith('【模擬データ】'));
            Task patch=new Task(Id=old.Id,Status='Completed',Description=old.Description+'\n確認結果 / '+reason);
            update as user patch;
            saved=old.Id;
        }
        Task result=[SELECT Status,IsClosed,Description,ActivityDate FROM Task WHERE Id=:saved WITH USER_MODE];
        return summary(result);
    }
}
